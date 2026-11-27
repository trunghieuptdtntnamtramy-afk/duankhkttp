import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import {
  ShieldCheck,
  Users,
  School,
  BookOpen,
  BarChart3,
  Bot,
  MessageSquare,
  Download,
  FileSpreadsheet,
  Printer,
  Check,
  X,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { db, formatFirestoreErrorMessage } from '../lib/firebase';
import { exportMultiSheetExcel, printCurrentReportAsPdf } from '../lib/exportUtils';
import { useAuth } from '../contexts/AuthContext';
import {
  Classroom,
  DEFAULT_CLASS_OPTIONS,
  HIGH_SCHOOL_SUBJECTS,
  QuizResult,
  StudyTask,
  SupportFeedback,
  SurveyRecord,
  TextbookLink,
  UserProfile,
} from '../types/edusmart';

type AdminTab = 'users' | 'classes' | 'textbooks' | 'stats' | 'system' | 'feedbacks';

export const AdminPage: React.FC = () => {
  const { user, isAdmin, isSuperAdmin, systemConfig } = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [textbooks, setTextbooks] = useState<TextbookLink[]>([]);
  const [surveys, setSurveys] = useState<SurveyRecord[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [quizzes, setQuizzes] = useState<QuizResult[]>([]);
  const [feedbacks, setFeedbacks] = useState<SupportFeedback[]>([]);

  // Teacher class assignment draft
  const [teacherClassesDraft, setTeacherClassesDraft] = useState<Record<string, string>>({});

  // Classroom creation form
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<'10' | '11' | '12'>('10');
  const [newHomeroomName, setNewHomeroomName] = useState('');
  const [newAcademicYear, setNewAcademicYear] = useState('2025–2026');

  // Textbook form
  const [tbGrade, setTbGrade] = useState<'10' | '11' | '12'>('10');
  const [tbSubject, setTbSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);
  const [tbTitle, setTbTitle] = useState('');
  const [tbDesc, setTbDesc] = useState('');
  const [tbUrl, setTbUrl] = useState('');
  const [tbRefNote, setTbRefNote] = useState('');

  // System config form
  const [aiEnabled, setAiEnabled] = useState(systemConfig.aiEnabled);
  const [aiGuidance, setAiGuidance] = useState(systemConfig.aiSystemGuidance);
  const [banner, setBanner] = useState(systemConfig.announcementBanner || '');
  const [academicYear, setAcademicYear] = useState(systemConfig.academicYear);
  const [supportEmail, setSupportEmail] = useState(systemConfig.supportEmail || '');

  // Feedback response draft
  const [adminNotesDraft, setAdminNotesDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    setAiEnabled(systemConfig.aiEnabled);
    setAiGuidance(systemConfig.aiSystemGuidance);
    setBanner(systemConfig.announcementBanner || '');
    setAcademicYear(systemConfig.academicYear);
    setSupportEmail(systemConfig.supportEmail || '');
  }, [systemConfig]);

  useEffect(() => {
    if (!user || !isAdmin) return;

    const unsubs: Array<() => void> = [];
    unsubs.push(
      onSnapshot(collection(db, 'users'), (s) =>
        setUsers(s.docs.map((d) => d.data() as UserProfile))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'classes'), orderBy('name', 'asc')), (s) =>
        setClasses(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Classroom, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'textbookLinks'), orderBy('grade', 'asc')), (s) =>
        setTextbooks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TextbookLink, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(collection(db, 'surveys'), (s) =>
        setSurveys(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SurveyRecord, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(collection(db, 'studyTasks'), (s) =>
        setTasks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyTask, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(collection(db, 'quizResults'), (s) =>
        setQuizzes(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizResult, 'id'>) })))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'feedbacks'), orderBy('createdAt', 'desc')), (s) =>
        setFeedbacks(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportFeedback, 'id'>) })))
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [user, isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="bg-white rounded-3xl border border-red-200 p-8 text-center max-w-xl mx-auto">
        <ShieldCheck className="w-10 h-10 text-[#D71920] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#0F2942]">Khu vực chỉ dành cho Quản trị viên</h2>
        <p className="text-sm text-[#3E5871] mt-2">
          Quyền Quản trị được xác thực trực tiếp trên máy chủ và Firestore Security Rules. Tài khoản hiện tại không có quyền Quản trị.
        </p>
      </div>
    );
  }

  const handleTeacherApproval = async (target: UserProfile, status: 'approved' | 'rejected') => {
    setError(null);
    setNotice(null);
    const rawClasses = teacherClassesDraft[target.uid] ?? (target.assignedClasses || []).join(', ');
    const parsedClasses = rawClasses
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);

    try {
      await updateDoc(doc(db, 'users', target.uid), {
        approvalStatus: status,
        assignedClasses: parsedClasses,
        updatedAt: serverTimestamp(),
      });
      setNotice(`Đã cập nhật trạng thái giáo viên ${target.fullName}.`);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleToggleAdminRole = async (target: UserProfile, makeAdmin: boolean) => {
    if (!isSuperAdmin) return;
    setError(null);
    setNotice(null);
    try {
      if (makeAdmin) {
        await setDoc(doc(db, 'admins', target.uid), {
          uid: target.uid,
          role: 'admin',
          email: `${target.uid}@edusmart.local`,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'users', target.uid), {
          role: 'admin',
          approvalStatus: 'approved',
          updatedAt: serverTimestamp(),
        });
      } else {
        await deleteDoc(doc(db, 'admins', target.uid));
        await updateDoc(doc(db, 'users', target.uid), {
          role: 'teacher',
          updatedAt: serverTimestamp(),
        });
      }
      setNotice(`Đã cập nhật quyền Quản trị cho ${target.fullName}.`);
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (newClassName.trim().length < 2) {
      setError('Tên lớp cần ít nhất 2 ký tự (ví dụ: 10A1).');
      return;
    }
    try {
      await addDoc(collection(db, 'classes'), {
        name: newClassName.trim().slice(0, 40),
        grade: newClassGrade,
        homeroomTeacherName: newHomeroomName.trim().slice(0, 120),
        academicYear: newAcademicYear.trim().slice(0, 20),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewClassName('');
      setNewHomeroomName('');
      setNotice('Đã thêm lớp học mới thành công.');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleCreateTextbook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (tbTitle.trim().length < 2 || tbDesc.trim().length < 2) {
      setError('Vui lòng nhập tên tài liệu và mô tả.');
      return;
    }
    if (tbUrl.trim() && !tbUrl.trim().startsWith('https://')) {
      setError('Liên kết tài liệu phải bắt đầu bằng https:// để đảm bảo an toàn.');
      return;
    }

    try {
      await addDoc(collection(db, 'textbookLinks'), {
        grade: tbGrade,
        subject: tbSubject,
        title: tbTitle.trim().slice(0, 200),
        description: tbDesc.trim().slice(0, 1000),
        officialUrl: tbUrl.trim().slice(0, 500),
        referenceNote: tbRefNote.trim().slice(0, 1000),
        updatedBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setTbTitle('');
      setTbDesc('');
      setTbUrl('');
      setTbRefNote('');
      setNotice('Đã cập nhật học liệu vào Kho SGK.');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleSaveSystemConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await setDoc(doc(db, 'systemConfig', 'main'), {
        aiEnabled,
        aiSystemGuidance: aiGuidance.trim().slice(0, 3000),
        announcementBanner: banner.trim().slice(0, 500),
        academicYear: academicYear.trim().slice(0, 20),
        supportEmail: supportEmail.trim().slice(0, 180),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setNotice('Đã lưu cấu hình AI & hệ thống.');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleUpdateFeedback = async (fb: SupportFeedback, status: 'new' | 'reviewing' | 'resolved') => {
    setError(null);
    try {
      await updateDoc(doc(db, 'feedbacks', fb.id), {
        status,
        adminNote: (adminNotesDraft[fb.id] ?? fb.adminNote ?? '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
      setNotice('Đã cập nhật trạng thái xử lý phản hồi.');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    }
  };

  const handleBackupJson = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      users,
      classes,
      textbooks,
      surveys,
      tasks,
      quizzes,
      feedbacks,
      systemConfig,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EDU_SMART_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAllExcel = () => {
    exportMultiSheetExcel(`EDU_SMART_ThongKeToanTruong_${new Date().toISOString().slice(0, 10)}`, [
      {
        name: 'TaiKhoan',
        rows: users.map((u) => ({
          'Họ tên': u.fullName,
          'Vai trò': u.role,
          'Trạng thái': u.approvalStatus,
          'Lớp': u.className || u.homeroomClass || '',
          'Lớp giảng dạy': (u.assignedClasses || []).join(', '),
          'Xác minh Email': u.emailVerified ? 'Đã xác minh' : 'Chưa',
        })),
      },
      {
        name: 'KhaoSat',
        rows: surveys.map((s) => ({
          'Học sinh': s.studentName,
          'Lớp': s.className,
          'Giai đoạn': s.phase === 'pre' ? 'Trước' : 'Sau',
          'Tự học': s.selfStudyScore,
          'Lập kế hoạch': s.planningScore,
          'Tư duy độc lập': s.independentThinkingScore,
          'Kiểm chứng': s.factCheckScore,
        })),
      },
      {
        name: 'KetQuaKiemTra',
        rows: quizzes.map((q) => ({
          'Học sinh': q.studentName,
          'Lớp': q.className,
          'Môn': q.subject,
          'Chủ đề': q.topic,
          'Điểm (%)': q.scorePercent,
        })),
      },
    ]);
  };

  const pendingTeachers = users.filter((u) => u.role === 'teacher' && u.approvalStatus === 'pending');

  return (
    <div className="space-y-6 print-container">
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#FEE2E2] text-[#D71920] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F2942]">Quản trị Hệ thống EDU SMART</h1>
            <p className="text-sm text-[#54708C]">
              Vai trò: {isSuperAdmin ? 'Super Admin' : 'Admin'} · Kiểm soát tài khoản, giáo viên, học liệu và cấu hình AI
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            onClick={handleBackupJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Sao lưu JSON
          </button>
          <button
            onClick={handleExportAllExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DDF5EC] text-[#0F6B4B] text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel
          </button>
          <button
            onClick={printCurrentReportAsPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1768AA] text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            In PDF
          </button>
        </div>
      </div>

      {/* Admin Sub-Navigation */}
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-2 flex flex-wrap gap-1.5 no-print">
        {[
          { id: 'users', label: `Tài khoản & Giáo viên (${pendingTeachers.length} chờ duyệt)`, icon: Users },
          { id: 'classes', label: 'Lớp học', icon: School },
          { id: 'textbooks', label: 'Kho SGK & Học liệu', icon: BookOpen },
          { id: 'stats', label: 'Thống kê & Khảo sát', icon: BarChart3 },
          { id: 'system', label: 'Cấu hình AI & Nội dung', icon: Bot },
          { id: 'feedbacks', label: `Góp ý & Báo lỗi (${feedbacks.filter((f) => f.status === 'new').length})`, icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as AdminTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === item.id ? 'bg-[#1768AA] text-white' : 'text-[#3E5871] hover:bg-[#EAF5FF]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-[#D71920] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-xl bg-[#DDF5EC] border border-[#86EFAC] text-xs sm:text-sm text-[#0F6B4B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 1: USERS & TEACHERS */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F2942]">Danh sách tài khoản & Phê duyệt Giáo viên</h2>
          <div className="space-y-3">
            {users.map((u) => (
              <div key={u.uid} className="p-4 rounded-xl bg-[#EAF5FF]/40 border border-[#D5EAFE] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-[#0F2942]">{u.fullName}</p>
                    <p className="text-xs text-[#54708C]">
                      Vai trò: <strong>{u.role}</strong> · Trạng thái: <strong>{u.approvalStatus}</strong> ·{' '}
                      {u.className ? `Lớp ${u.className}` : `${u.subject || '—'} · CN: ${u.homeroomClass || 'Không'}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {u.role === 'teacher' && (
                      <>
                        <button
                          onClick={() => handleTeacherApproval(u, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DDF5EC] text-[#0F6B4B] text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Duyệt & Lưu lớp
                        </button>
                        <button
                          onClick={() => handleTeacherApproval(u, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-[#D71920] text-xs font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Từ chối
                        </button>
                      </>
                    )}
                    {isSuperAdmin && u.role !== 'super_admin' && u.role !== 'student' && (
                      <button
                        onClick={() => handleToggleAdminRole(u, u.role !== 'admin')}
                        className="px-3 py-1.5 rounded-lg bg-[#1768AA] text-white text-xs font-semibold cursor-pointer"
                      >
                        {u.role === 'admin' ? 'Hạ xuống Giáo viên' : 'Cấp quyền Admin'}
                      </button>
                    )}
                  </div>
                </div>

                {u.role === 'teacher' && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#3E5871]">Lớp phân công giảng dạy (cách nhau dấu phẩy):</span>
                    <input
                      type="text"
                      value={teacherClassesDraft[u.uid] ?? (u.assignedClasses || []).join(', ')}
                      onChange={(e) =>
                        setTeacherClassesDraft((prev) => ({ ...prev, [u.uid]: e.target.value }))
                      }
                      placeholder={`Ví dụ: ${DEFAULT_CLASS_OPTIONS.slice(0, 3).join(', ')}`}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[#D5EAFE] bg-white"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: CLASSES */}
      {tab === 'classes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateClass} className="lg:col-span-5 bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-4">
            <h2 className="text-base font-bold text-[#0F2942]">Thêm lớp học mới</h2>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Tên lớp</label>
              <input
                type="text"
                required
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="Ví dụ: 10A1"
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1">Khối</label>
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(e.target.value as '10' | '11' | '12')}
                  className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  <option value="10">Khối 10</option>
                  <option value="11">Khối 11</option>
                  <option value="12">Khối 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1">Năm học</label>
                <input
                  type="text"
                  required
                  value={newAcademicYear}
                  onChange={(e) => setNewAcademicYear(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Giáo viên chủ nhiệm</label>
              <input
                type="text"
                value={newHomeroomName}
                onChange={(e) => setNewHomeroomName(e.target.value)}
                placeholder="Tên giáo viên chủ nhiệm"
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1768AA] text-white text-sm font-bold cursor-pointer">
              Lưu lớp học
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0F2942]">Danh sách lớp học đã tạo</h2>
            {classes.length === 0 ? (
              <p className="text-sm text-[#54708C]">Chưa có lớp học nào được cấu hình.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {classes.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE] flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-[#0F2942]">Lớp {c.name} (Khối {c.grade})</p>
                      <p className="text-xs text-[#54708C]">
                        GVCN: {c.homeroomTeacherName || 'Chưa gán'} · {c.academicYear}
                      </p>
                    </div>
                    <button
                      onClick={() => deleteDoc(doc(db, 'classes', c.id))}
                      className="p-1.5 text-[#54708C] hover:text-[#D71920] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: TEXTBOOK LIBRARY */}
      {tab === 'textbooks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateTextbook} className="lg:col-span-5 bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3.5">
            <h2 className="text-base font-bold text-[#0F2942]">Thêm tài liệu vào Kho SGK</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1">Khối lớp</label>
                <select
                  value={tbGrade}
                  onChange={(e) => setTbGrade(e.target.value as '10' | '11' | '12')}
                  className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1">Môn học</label>
                <select
                  value={tbSubject}
                  onChange={(e) => setTbSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  {HIGH_SCHOOL_SUBJECTS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Tên tài liệu / Sách giáo khoa</label>
              <input
                type="text"
                required
                value={tbTitle}
                onChange={(e) => setTbTitle(e.target.value)}
                placeholder="Ví dụ: SGK Toán 10 – Kết nối tri thức"
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Mô tả nội dung</label>
              <textarea
                required
                rows={2}
                value={tbDesc}
                onChange={(e) => setTbDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Liên kết chính thức (https://...)</label>
              <input
                type="url"
                value={tbUrl}
                onChange={(e) => setTbUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1">Tài liệu tham khảo thêm</label>
              <input
                type="text"
                value={tbRefNote}
                onChange={(e) => setTbRefNote(e.target.value)}
                placeholder="Sách bài tập, chuyên đề ôn thi..."
                className="w-full px-3 py-2 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#1768AA] text-white text-sm font-bold cursor-pointer">
              Cập nhật học liệu
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3">
            <h2 className="text-base font-bold text-[#0F2942]">Học liệu đang lưu trong hệ thống ({textbooks.length})</h2>
            <div className="space-y-2.5">
              {textbooks.map((tb) => (
                <div key={tb.id} className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#1768AA]">Lớp {tb.grade} · {tb.subject}</p>
                    <p className="text-sm font-bold text-[#0F2942]">{tb.title}</p>
                    <p className="text-xs text-[#3E5871] mt-0.5">{tb.description}</p>
                  </div>
                  <button
                    onClick={() => deleteDoc(doc(db, 'textbookLinks', tb.id))}
                    className="p-1.5 text-[#54708C] hover:text-[#D71920] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SCHOOL STATS & SURVEYS */}
      {tab === 'stats' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
              <p className="text-xs text-[#54708C]">Tổng người dùng</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{users.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
              <p className="text-xs text-[#54708C]">Tổng phiếu khảo sát</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#1768AA] mt-1">{surveys.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
              <p className="text-xs text-[#54708C]">Nhiệm vụ Study Lens</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F6B4B] mt-1">{tasks.length}</p>
            </div>
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
              <p className="text-xs text-[#54708C]">Bài Tự kiểm tra</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{quizzes.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5">
            <h2 className="text-base font-bold text-[#0F2942] mb-3">Danh sách phiếu Khảo sát toàn trường</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#EAF5FF] text-[#54708C]">
                    <th className="py-2 pr-4 font-semibold">Học sinh</th>
                    <th className="py-2 pr-4 font-semibold">Lớp</th>
                    <th className="py-2 pr-4 font-semibold">Giai đoạn</th>
                    <th className="py-2 pr-4 font-semibold">Tự học</th>
                    <th className="py-2 pr-4 font-semibold">Tư duy độc lập</th>
                    <th className="py-2 font-semibold">Kiểm chứng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAF5FF]">
                  {surveys.slice(0, 20).map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-4 font-semibold text-[#0F2942]">{s.studentName}</td>
                      <td className="py-2 pr-4 text-[#3E5871]">{s.className}</td>
                      <td className="py-2 pr-4">{s.phase === 'pre' ? 'Trước' : 'Sau'}</td>
                      <td className="py-2 pr-4 font-mono tabular-nums">{s.selfStudyScore}/5</td>
                      <td className="py-2 pr-4 font-mono tabular-nums">{s.independentThinkingScore}/5</td>
                      <td className="py-2 font-mono tabular-nums">{s.factCheckScore}/5</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI & SYSTEM CONFIG */}
      {tab === 'system' && (
        <form onSubmit={handleSaveSystemConfig} className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F2942]">Quản lý Gia sư AI & Nội dung hệ thống</h2>

          <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#EAF5FF]/60 border border-[#D5EAFE] cursor-pointer">
            <input
              type="checkbox"
              checked={aiEnabled}
              onChange={(e) => setAiEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#1768AA]"
            />
            <span className="text-sm font-semibold text-[#0F2942]">
              Cho phép học sinh sử dụng Gia sư AI (AI Coach)
            </span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
              Hướng dẫn sư phạm bổ sung gửi kèm cho Gia sư AI
            </label>
            <textarea
              rows={3}
              value={aiGuidance}
              onChange={(e) => setAiGuidance(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
              Thông báo nổi bật đầu Trang chủ (để trống nếu không hiển thị)
            </label>
            <input
              type="text"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              placeholder="Ví dụ: Tuần lễ tự học chủ động – Các lớp hoàn thành khảo sát trước thứ Sáu."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Năm học hiện tại</label>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Email hỗ trợ hiển thị công khai</label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
          </div>

          <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#1768AA] text-white text-sm font-bold cursor-pointer">
            Lưu cấu hình hệ thống
          </button>
        </form>
      )}

      {/* TAB 6: FEEDBACKS */}
      {tab === 'feedbacks' && (
        <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold text-[#0F2942]">Quản lý Góp ý & Báo lỗi</h2>
          {feedbacks.length === 0 ? (
            <p className="text-sm text-[#54708C]">Chưa có phản hồi nào từ người dùng.</p>
          ) : (
            feedbacks.map((fb) => (
              <div key={fb.id} className="p-4 rounded-xl bg-[#EAF5FF]/40 border border-[#D5EAFE] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#0F2942]">
                    {fb.fullName} ({fb.roleLabel} · {fb.classOrSubject})
                  </span>
                  <span className="font-semibold text-[#1768AA]">
                    {fb.category === 'bug' ? 'Báo lỗi' : 'Góp ý'} · Trạng thái: {fb.status}
                  </span>
                </div>
                <p className="text-sm text-[#3E5871]">{fb.content}</p>
                {fb.attachmentName && (
                  <p className="text-xs text-[#54708C]">Tệp đính kèm: {fb.attachmentName}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={adminNotesDraft[fb.id] ?? fb.adminNote ?? ''}
                    onChange={(e) => setAdminNotesDraft((p) => ({ ...p, [fb.id]: e.target.value }))}
                    placeholder="Ghi chú phản hồi cho người gửi..."
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-[#D5EAFE] bg-white text-xs"
                  />
                  <button
                    onClick={() => handleUpdateFeedback(fb, 'reviewing')}
                    className="px-3 py-1.5 rounded-lg bg-[#EAF5FF] text-[#1768AA] text-xs font-semibold cursor-pointer"
                  >
                    Đang xử lý
                  </button>
                  <button
                    onClick={() => handleUpdateFeedback(fb, 'resolved')}
                    className="px-3 py-1.5 rounded-lg bg-[#DDF5EC] text-[#0F6B4B] text-xs font-semibold cursor-pointer"
                  >
                    Hoàn tất
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
