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
import {
  LifeBuoy,
  Mail,
  ChevronDown,
  ChevronUp,
  Send,
  Paperclip,
  AlertCircle,
  CheckCircle2,
  BookOpenCheck,
} from 'lucide-react';
import { db, OperationType, handleFirestoreError, formatFirestoreErrorMessage } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { NavTab, SupportFeedback } from '../types/edusmart';

const FAQS = [
  {
    q: 'Làm sao để xác minh địa chỉ Gmail sau khi đăng ký tài khoản?',
    a: 'Sau khi đăng ký, hệ thống tự động gửi một email chứa liên kết xác minh tới hộp thư Gmail của bạn. Hãy mở Gmail (kiểm tra cả mục Quảng cáo/Spam), nhấn vào liên kết xác minh rồi quay lại website bấm nút "Tôi đã xác minh, kiểm tra lại".',
  },
  {
    q: 'Vì sao tài khoản Giáo viên đăng ký xong vẫn chưa xem được danh sách lớp?',
    a: 'Để bảo vệ thông tin học sinh, mọi tài khoản Giáo viên sau khi xác minh Gmail cần được Quản trị viên nhà trường phê duyệt và phân công lớp giảng dạy tại mục Quản trị hệ thống.',
  },
  {
    q: 'Gia sư AI có giải giúp toàn bộ bài tập về nhà không?',
    a: 'Không. EDU SMART được thiết kế theo triết lý 5T: em cần tự suy nghĩ trước (Think First), sau đó AI Coach chỉ gợi ý từng bước và đặt câu hỏi định hướng để em tự hoàn thành và kiểm chứng lại bằng sách giáo khoa (Verify).',
  },
  {
    q: 'Khi gặp lỗi auth/unauthorized-domain trên Firebase thì xử lý thế nào?',
    a: 'Quản trị viên cần vào Firebase Console > Authentication > Settings > Authorized domains và thêm tên miền đang chạy website vào danh sách cho phép.',
  },
];

export const SupportPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const { user, profile, systemConfig } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [fullName, setFullName] = useState('');
  const [roleLabel, setRoleLabel] = useState('Học sinh');
  const [classOrSubject, setClassOrSubject] = useState('');
  const [category, setCategory] = useState<'feedback' | 'bug'>('feedback');
  const [content, setContent] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [myFeedbacks, setMyFeedbacks] = useState<SupportFeedback[]>([]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName || '');
      setRoleLabel(
        profile.role === 'teacher'
          ? 'Giáo viên'
          : profile.role === 'admin' || profile.role === 'super_admin'
            ? 'Quản trị viên'
            : 'Học sinh'
      );
      setClassOrSubject(profile.className || profile.subject || profile.homeroomClass || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !user.emailVerified) return;

    const q = query(
      collection(db, 'feedbacks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyFeedbacks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupportFeedback, 'id'>) })));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'feedbacks');
      }
    );
    return () => unsub();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!user || !user.emailVerified) {
      setError('Vui lòng đăng nhập và xác minh Gmail trước khi gửi góp ý hoặc báo lỗi.');
      return;
    }

    if (fullName.trim().length < 2 || classOrSubject.trim().length < 1 || content.trim().length < 5) {
      setError('Vui lòng nhập đầy đủ họ tên, lớp/bộ môn và nội dung (ít nhất 5 ký tự).');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'feedbacks'), {
        userId: user.uid,
        fullName: fullName.trim().slice(0, 120),
        roleLabel: roleLabel.slice(0, 60),
        classOrSubject: classOrSubject.trim().slice(0, 80),
        category,
        content: content.trim().slice(0, 3000),
        attachmentName: attachmentName.slice(0, 200),
        status: 'new',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setContent('');
      setAttachmentName('');
      setSuccess('Đã gửi góp ý/báo lỗi thành công! Ban quản trị EDU SMART sẽ phản hồi sớm nhất.');
    } catch (err) {
      setError(formatFirestoreErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#D5EAFE] text-[#1768AA] flex items-center justify-center">
            <LifeBuoy className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F2942]">Trung tâm Hỗ trợ & Hướng dẫn sử dụng</h1>
            <p className="text-sm text-[#54708C]">
              Giải đáp thắc mắc, hướng dẫn tự học 5T và tiếp nhận góp ý từ học sinh, giáo viên
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1768AA] bg-[#EAF5FF] px-4 py-2.5 rounded-xl">
          <Mail className="w-4 h-4" />
          <span>Quản trị: {systemConfig.supportEmail || 'trunghieuptdtntnamtramy@gmail.com'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Guide + FAQ */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#1768AA]">
              <BookOpenCheck className="w-5 h-5" />
              <h2 className="text-lg font-bold text-[#0F2942]">Hướng dẫn sử dụng nhanh EDU SMART</h2>
            </div>
            <ol className="space-y-2 text-sm text-[#3E5871] list-decimal list-inside leading-relaxed">
              <li>Đăng ký hoặc đăng nhập tài khoản Gmail tại mục <strong>Tài khoản</strong> và xác minh email.</li>
              <li>Thực hiện phiếu <strong>Khảo sát Trước khi sử dụng</strong> để ghi nhận điểm xuất phát.</li>
              <li>Học theo đúng thứ tự 5 phân hệ: <strong>Study Lens → Think First → AI Coach → Verify → Self Test</strong>.</li>
              <li>Theo dõi biểu đồ tiến độ và xuất báo cáo học tập tại mục <strong>Tiến độ bài học</strong>.</li>
            </ol>
          </div>

          <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#0F2942]">Câu hỏi thường gặp</h2>
            <div className="divide-y divide-[#EAF5FF]">
              {FAQS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={idx} className="py-3">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="w-full flex items-center justify-between gap-3 text-left text-sm font-semibold text-[#0F2942] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      {open ? (
                        <ChevronUp className="w-4 h-4 text-[#1768AA] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#54708C] shrink-0" />
                      )}
                    </button>
                    {open && (
                      <p className="mt-2 text-xs sm:text-sm text-[#3E5871] leading-relaxed">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Feedback & Bug Report Form */}
        <div className="lg:col-span-6 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#0F2942]">Gửi Góp ý hoặc Báo lỗi hệ thống</h2>

            {!user && (
              <div className="p-3.5 rounded-xl bg-[#EAF5FF] text-xs sm:text-sm text-[#1768AA] flex items-center justify-between gap-3">
                <span>Vui lòng đăng nhập Gmail đã xác minh để gửi phản hồi.</span>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="px-3 py-1.5 rounded-lg bg-[#1768AA] text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Đăng nhập
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-xs sm:text-sm text-[#D71920] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 rounded-xl bg-[#DDF5EC] text-xs sm:text-sm text-[#0F6B4B] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Họ và tên</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nhập họ và tên"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Vai trò</label>
                <select
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  <option value="Học sinh">Học sinh</option>
                  <option value="Giáo viên">Giáo viên</option>
                  <option value="Quản trị viên">Quản trị viên</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Lớp hoặc bộ môn</label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={classOrSubject}
                  onChange={(e) => setClassOrSubject(e.target.value)}
                  placeholder="Ví dụ: 11A1 hoặc Bộ môn Toán"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Loại phản hồi</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as 'feedback' | 'bug')}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  <option value="feedback">Góp ý cải tiến</option>
                  <option value="bug">Báo lỗi kỹ thuật</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Nội dung chi tiết</label>
              <textarea
                required
                rows={4}
                maxLength={3000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Mô tả góp ý hoặc sự cố bạn gặp phải..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
                Tệp đính kèm (nếu có – chụp màn hình hoặc tài liệu minh họa)
              </label>
              <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-dashed border-[#4C9FE0] bg-[#EAF5FF]/30 text-xs text-[#1768AA] cursor-pointer">
                <Paperclip className="w-4 h-4" />
                <span>{attachmentName ? `Đã chọn: ${attachmentName}` : 'Chọn tệp từ thiết bị (tùy chọn)'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    setAttachmentName(file ? file.name : '');
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Đang gửi...' : 'Gửi phản hồi tới Quản trị viên'}
            </button>
          </form>

          {myFeedbacks.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F2942]">Phản hồi bạn đã gửi</h3>
              <div className="space-y-2">
                {myFeedbacks.map((fb) => (
                  <div key={fb.id} className="p-3 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE] text-xs space-y-1">
                    <div className="flex items-center justify-between font-semibold text-[#0F2942]">
                      <span>{fb.category === 'bug' ? 'Báo lỗi' : 'Góp ý'} · {fb.classOrSubject}</span>
                      <span className="text-[#1768AA]">
                        {fb.status === 'resolved'
                          ? 'Đã xử lý'
                          : fb.status === 'reviewing'
                            ? 'Đang xem xét'
                            : 'Mới tiếp nhận'}
                      </span>
                    </div>
                    <p className="text-[#3E5871]">{fb.content}</p>
                    {fb.adminNote && (
                      <p className="text-[#0F6B4B] font-medium">Phản hồi từ Quản trị: {fb.adminNote}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
