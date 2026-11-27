import React, { useState } from 'react';
import { MailCheck, RefreshCw, LogIn, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { NavTab } from '../types/edusmart';

interface VerificationGateProps {
  onNavigate: (tab: NavTab) => void;
  requireTeacherApproval?: boolean;
  children: React.ReactNode;
}

export const VerificationGate: React.FC<VerificationGateProps> = ({
  onNavigate,
  requireTeacherApproval = false,
  children,
}) => {
  const { user, profile, authReady, resendVerificationEmail, refreshVerificationStatus } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!authReady) {
    return (
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center text-sm text-[#3E5871]">
        Đang kiểm tra trạng thái tài khoản...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 text-center max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-[#EAF5FF] text-[#1768AA] flex items-center justify-center mx-auto mb-4">
          <LogIn className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#0F2942] mb-2">Vui lòng đăng nhập để sử dụng chức năng này</h3>
        <p className="text-sm text-[#3E5871] mb-6 leading-relaxed">
          Mỗi học sinh và giáo viên có không gian lưu trữ dữ liệu học tập, khảo sát và tiến độ riêng biệt trên EDU SMART.
        </p>
        <button
          onClick={() => onNavigate('account')}
          className="px-5 py-2.5 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Đi tới trang Đăng nhập / Đăng ký
        </button>
      </div>
    );
  }

  if (!user.emailVerified) {
    const handleResend = async () => {
      setBusy(true);
      setErr(null);
      setNotice(null);
      try {
        await resendVerificationEmail();
        setNotice(`Đã gửi lại liên kết xác minh tới Gmail ${user.email}. Em hãy kiểm tra cả hộp thư Đến và Spam.`);
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Không thể gửi email xác minh.');
      } finally {
        setBusy(false);
      }
    };

    const handleRefresh = async () => {
      setBusy(true);
      setErr(null);
      setNotice(null);
      try {
        const ok = await refreshVerificationStatus();
        if (!ok) {
          setErr('Tài khoản vẫn chưa được xác minh. Vui lòng nhấn vào liên kết trong Gmail rồi thử lại.');
        }
      } catch (e) {
        setErr(e instanceof Error ? e.message : 'Không thể kiểm tra trạng thái xác minh.');
      } finally {
        setBusy(false);
      }
    };

    return (
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
          <MailCheck className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#0F2942] mb-2">Xác minh Gmail để mở khóa dữ liệu học tập</h3>
        <p className="text-sm text-[#3E5871] leading-relaxed mb-4">
          Hệ thống yêu cầu xác minh địa chỉ Gmail <strong>{user.email}</strong> để bảo vệ dữ liệu học tập cá nhân trước khi lưu bài học, khảo sát hoặc trao đổi với Gia sư AI.
        </p>

        {notice && (
          <div className="mb-4 p-3 rounded-xl bg-[#DDF5EC] text-[#0F6B4B] text-xs font-medium">{notice}</div>
        )}
        {err && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-[#D71920] text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{err}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleRefresh}
            disabled={busy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            Tôi đã xác minh, kiểm tra lại
          </button>
          <button
            onClick={handleResend}
            disabled={busy}
            className="px-4 py-2.5 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-sm font-semibold disabled:opacity-60 transition-colors cursor-pointer"
          >
            Gửi lại email xác minh
          </button>
        </div>
      </div>
    );
  }

  if (requireTeacherApproval && profile?.role === 'teacher' && profile.approvalStatus !== 'approved') {
    return (
      <div className="bg-white rounded-2xl border border-[#D5EAFE] p-8 max-w-xl mx-auto text-center">
        <div className="w-12 h-12 rounded-xl bg-[#EAF5FF] text-[#1768AA] flex items-center justify-center mx-auto mb-4">
          <Clock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#0F2942] mb-2">
          {profile.approvalStatus === 'rejected'
            ? 'Tài khoản giáo viên chưa được duyệt'
            : 'Tài khoản giáo viên đang chờ Quản trị viên phê duyệt'}
        </h3>
        <p className="text-sm text-[#3E5871] leading-relaxed mb-4">
          {profile.approvalStatus === 'rejected'
            ? 'Vui lòng liên hệ Quản trị viên Trường PTDT Nội trú THPT Quảng Nam để kiểm tra thông tin phân công giảng dạy.'
            : 'Sau khi Quản trị viên phê duyệt và phân công lớp giảng dạy, thầy/cô sẽ xem được tiến độ, kết quả khảo sát và bài kiểm tra của học sinh thuộc lớp được phân công.'}
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
