import React, { useState } from 'react';
import {
  UserCheck,
  GraduationCap,
  ShieldAlert,
  MailCheck,
  KeyRound,
  LogOut,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Copy,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  DEFAULT_CLASS_OPTIONS,
  HIGH_SCHOOL_SUBJECTS,
  NavTab,
} from '../types/edusmart';

export const AccountPage: React.FC<{ onNavigate: (tab: NavTab) => void }> = ({ onNavigate }) => {
  const {
    user,
    profile,
    pii,
    isAdmin,
    isSuperAdmin,
    authError,
    clearAuthError,
    registerStudent,
    registerTeacher,
    loginWithEmail,
    loginWithGoogle,
    completeGoogleOnboarding,
    resendVerificationEmail,
    refreshVerificationStatus,
    requestPasswordReset,
    changeUserPassword,
    logout,
  } = useAuth();

  const [roleTab, setRoleTab] = useState<'student' | 'teacher'>('student');
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [needsGoogleOnboarding, setNeedsGoogleOnboarding] = useState(false);

  // Login / Forgot fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');

  // Shared registration fields
  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [phone, setPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // Role-specific fields
  const [studentClass, setStudentClass] = useState<string>(DEFAULT_CLASS_OPTIONS[0]);
  const [homeroomClass, setHomeroomClass] = useState<string>('Không áp dụng');
  const [teacherSubject, setTeacherSubject] = useState<string>(HIGH_SCHOOL_SUBJECTS[0]);

  // Password change when logged in
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');

  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : '';

  const handleCopyDomain = () => {
    if (!currentDomain) return;
    navigator.clipboard.writeText(currentDomain);
    setCopiedDomain(true);
    setTimeout(() => setCopiedDomain(false), 2000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      await loginWithEmail(loginEmail, loginPassword);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Đăng nhập không thành công.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await loginWithGoogle();
      if (res.needsOnboarding) {
        setNeedsGoogleOnboarding(true);
        setFullName(user?.displayName || '');
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Đăng nhập Google không thành công.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);

    if (regPassword.length < 6) {
      setLocalError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }
    if (regPassword !== regConfirm) {
      setLocalError('Mật khẩu nhập lại không khớp.');
      return;
    }
    if (!regEmail.toLowerCase().includes('@')) {
      setLocalError('Vui lòng nhập địa chỉ Gmail hợp lệ.');
      return;
    }

    setBusy(true);
    try {
      if (roleTab === 'student') {
        await registerStudent({
          fullName,
          birthDate,
          className: studentClass,
          phone,
          email: regEmail,
          password: regPassword,
        });
        setNotice(
          'Đăng ký tài khoản Học sinh thành công! Một liên kết xác minh đã được gửi tới Gmail của em.'
        );
      } else {
        await registerTeacher({
          fullName,
          birthDate,
          homeroomClass,
          subject: teacherSubject,
          phone,
          email: regEmail,
          password: regPassword,
        });
        setNotice(
          'Đăng ký tài khoản Giáo viên thành công! Vui lòng xác minh Gmail và chờ Quản trị viên phê duyệt.'
        );
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Đăng ký không thành công.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setBusy(true);
    try {
      await completeGoogleOnboarding(roleTab, {
        fullName: fullName || user?.displayName || 'Thành viên EDU SMART',
        birthDate,
        phone,
        className: studentClass,
        homeroomClass,
        subject: teacherSubject,
      });
      setNeedsGoogleOnboarding(false);
      setNotice('Đã hoàn tất hồ sơ tài khoản EDU SMART!');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Không thể lưu hồ sơ.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    setBusy(true);
    try {
      await requestPasswordReset(resetEmail);
      setNotice(`Đã gửi email đặt lại mật khẩu tới ${resetEmail}. Vui lòng kiểm tra hộp thư.`);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Không thể gửi email đặt lại mật khẩu.');
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setNotice(null);
    if (newPass.length < 6 || newPass !== confirmNewPass) {
      setLocalError('Mật khẩu mới phải từ 6 ký tự và trùng khớp ở hai ô.');
      return;
    }
    setBusy(true);
    try {
      await changeUserPassword(newPass);
      setNewPass('');
      setConfirmNewPass('');
      setNotice('Đổi mật khẩu thành công!');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Không thể đổi mật khẩu.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Firebase Auth Unauthorized-Domain / Provider Troubleshooting Box */}
      {authError && (authError.needsDomainSetup || authError.needsProviderSetup) && (
        <div className="bg-white rounded-2xl border border-[#D71920] p-5 sm:p-6 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-[#D71920] shrink-0 mt-0.5" />
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[#D71920]">
                {authError.needsDomainSetup
                  ? 'Hướng dẫn khắc phục lỗi Firebase: Error (auth/unauthorized-domain)'
                  : 'Hướng dẫn bật phương thức đăng nhập trên Firebase Console'}
              </h3>
              <p className="text-sm text-[#0F2942]">{authError.message}</p>

              {authError.needsDomainSetup && (
                <div className="p-4 rounded-xl bg-[#EAF5FF] border border-[#D5EAFE] space-y-2 text-xs sm:text-sm text-[#0F2942]">
                  <p className="font-bold text-[#1768AA]">Thực hiện 4 bước sau (không thay đổi Firebase Project hiện tại):</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Mở <strong>Firebase Console</strong> của dự án hiện tại.</li>
                    <li>Vào mục <strong>Authentication &gt; Settings &gt; Authorized domains</strong>.</li>
                    <li>Nhấn <strong>Add domain</strong> và dán chính xác tên miền bên dưới:</li>
                  </ol>
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#D5EAFE] font-mono text-xs">
                    <span className="truncate">{currentDomain}</span>
                    <button
                      type="button"
                      onClick={handleCopyDomain}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1768AA] text-white font-sans font-semibold shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedDomain ? 'Đã chép' : 'Sao chép'}
                    </button>
                  </div>
                </div>
              )}

              {authError.needsProviderSetup && (
                <div className="p-4 rounded-xl bg-[#EAF5FF] border border-[#D5EAFE] text-xs sm:text-sm text-[#0F2942]">
                  <p className="font-bold text-[#1768AA] mb-1">Các bước bật Email/Mật khẩu & Google Sign-in:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Mở <strong>Firebase Console &gt; Authentication &gt; Sign-in method</strong>.</li>
                    <li>Chọn <strong>Email/Password</strong>, bật Enable và nhấn Save.</li>
                    <li>Kiểm tra mục <strong>Google</strong> cũng đã ở trạng thái Enabled.</li>
                  </ol>
                </div>
              )}

              <button
                type="button"
                onClick={clearAuthError}
                className="text-xs font-semibold text-[#54708C] hover:underline cursor-pointer"
              >
                Đóng hướng dẫn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logged-in Profile View */}
      {user && profile && !needsGoogleOnboarding ? (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-[#4C9FE0] uppercase tracking-wider">
                  {isSuperAdmin
                    ? 'Super Admin hệ thống'
                    : isAdmin
                      ? 'Quản trị viên'
                      : profile.role === 'teacher'
                        ? 'Giáo viên'
                        : 'Học sinh nội trú'}
                </p>
                <h1 className="font-display text-2xl font-bold text-[#0F2942] mt-1">{profile.fullName}</h1>
                <p className="text-xs sm:text-sm text-[#54708C] mt-1">
                  Gmail: {user.email} · UID: <span className="font-mono">{user.uid.slice(0, 10)}...</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && (
                  <button
                    onClick={() => onNavigate('admin')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D71920] text-white text-xs font-bold cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Mở trang Quản trị
                  </button>
                )}
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-bold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Đăng xuất
                </button>
              </div>
            </div>

            {notice && (
              <div className="p-3 rounded-xl bg-[#DDF5EC] text-[#0F6B4B] text-xs sm:text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
            {localError && (
              <div className="p-3 rounded-xl bg-red-50 text-[#D71920] text-xs sm:text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{localError}</span>
              </div>
            )}

            {/* Email Verification Status */}
            <div
              className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                user.emailVerified
                  ? 'bg-[#DDF5EC]/60 border-[#86EFAC]'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <MailCheck className={`w-5 h-5 ${user.emailVerified ? 'text-[#0F6B4B]' : 'text-amber-700'}`} />
                <div>
                  <p className="font-bold text-[#0F2942]">
                    {user.emailVerified ? 'Gmail đã được xác minh hợp lệ' : 'Gmail chưa xác minh'}
                  </p>
                  {!user.emailVerified && (
                    <p className="text-xs text-[#3E5871]">
                      Vui lòng mở Gmail, bấm vào đường dẫn xác minh rồi nhấn “Kiểm tra lại”.
                    </p>
                  )}
                </div>
              </div>

              {!user.emailVerified && (
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await refreshVerificationStatus();
                      } finally {
                        setBusy(false);
                      }
                    }}
                    disabled={busy}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1768AA] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                    Kiểm tra lại
                  </button>
                  <button
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await resendVerificationEmail();
                        setNotice('Đã gửi lại email xác minh!');
                      } catch (e) {
                        setLocalError(e instanceof Error ? e.message : 'Lỗi gửi email.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    disabled={busy}
                    className="px-3 py-1.5 rounded-lg bg-white text-[#1768AA] border border-[#D5EAFE] text-xs font-semibold cursor-pointer"
                  >
                    Gửi lại email
                  </button>
                </div>
              )}
            </div>

            {/* Profile Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
                <p className="text-xs text-[#54708C]">Ngày sinh</p>
                <p className="font-semibold text-[#0F2942] mt-0.5">{pii?.birthDate || 'Chưa cập nhật'}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
                <p className="text-xs text-[#54708C]">Số điện thoại</p>
                <p className="font-semibold text-[#0F2942] mt-0.5 font-mono tabular-nums">{pii?.phone || 'Chưa cập nhật'}</p>
              </div>
              {profile.role === 'student' ? (
                <div className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
                  <p className="text-xs text-[#54708C]">Lớp</p>
                  <p className="font-semibold text-[#0F2942] mt-0.5">{profile.className || '—'}</p>
                </div>
              ) : (
                <>
                  <div className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
                    <p className="text-xs text-[#54708C]">Bộ môn & Chủ nhiệm</p>
                    <p className="font-semibold text-[#0F2942] mt-0.5">
                      {profile.subject || '—'} · CN: {profile.homeroomClass || 'Không áp dụng'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
                    <p className="text-xs text-[#54708C]">Trạng thái duyệt giáo viên</p>
                    <p className="font-semibold text-[#1768AA] mt-0.5">
                      {profile.approvalStatus === 'approved'
                        ? `Đã duyệt (${(profile.assignedClasses || []).join(', ') || 'Chờ gán lớp'})`
                        : profile.approvalStatus === 'rejected'
                          ? 'Bị từ chối'
                          : 'Đang chờ Admin phê duyệt'}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Reset Password Section */}
            <form onSubmit={handleChangePassword} className="pt-4 border-t border-[#EAF5FF] space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F2942]">
                <KeyRound className="w-4 h-4 text-[#1768AA]" />
                <span>Đặt lại mật khẩu mới</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Mật khẩu mới (>= 6 ký tự)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
                <input
                  type="password"
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-sm font-semibold cursor-pointer"
                >
                  Cập nhật mật khẩu
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : user && (needsGoogleOnboarding || !profile) ? (
        /* Google First-Time Onboarding */
        <form
          onSubmit={handleCompleteOnboarding}
          className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-xl font-bold text-[#0F2942]">
            Hoàn tất hồ sơ EDU SMART ({user.email})
          </h2>
          <div className="flex gap-2 p-1 bg-[#EAF5FF] rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setRoleTab('student')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                roleTab === 'student' ? 'bg-[#1768AA] text-white' : 'text-[#3E5871]'
              }`}
            >
              A. HỌC SINH
            </button>
            <button
              type="button"
              onClick={() => setRoleTab('teacher')}
              className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                roleTab === 'teacher' ? 'bg-[#1768AA] text-white' : 'text-[#3E5871]'
              }`}
            >
              B. GIÁO VIÊN
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Họ và tên</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Ngày sinh</label>
              <input
                type="date"
                required
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Số điện thoại</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
              />
            </div>

            {roleTab === 'student' ? (
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Lớp</label>
                <select
                  value={studentClass}
                  onChange={(e) => setStudentClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                >
                  {DEFAULT_CLASS_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Lớp chủ nhiệm</label>
                  <select
                    value={homeroomClass}
                    onChange={(e) => setHomeroomClass(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  >
                    <option value="Không áp dụng">Không áp dụng</option>
                    {DEFAULT_CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Bộ môn</label>
                  <select
                    value={teacherSubject}
                    onChange={(e) => setTeacherSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  >
                    {HIGH_SCHOOL_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-xl bg-[#1768AA] text-white text-sm font-bold cursor-pointer"
            >
              Lưu hồ sơ & Tiếp tục
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-xl bg-[#EAF5FF] text-[#1768AA] text-sm font-semibold cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </form>
      ) : (
        /* Unauthenticated Login / Register / Forgot Password */
        <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 space-y-6">
          {/* Role Switcher: A. HỌC SINH | B. GIÁO VIÊN */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAF5FF] pb-4">
            <div className="flex items-center gap-2 p-1 bg-[#EAF5FF] rounded-xl">
              <button
                type="button"
                onClick={() => setRoleTab('student')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  roleTab === 'student' ? 'bg-[#1768AA] text-white' : 'text-[#3E5871]'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                A. HỌC SINH
              </button>
              <button
                type="button"
                onClick={() => setRoleTab('teacher')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  roleTab === 'teacher' ? 'bg-[#1768AA] text-white' : 'text-[#3E5871]'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                B. GIÁO VIÊN
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setLocalError(null);
                  setNotice(null);
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  authMode === 'login' ? 'bg-[#D5EAFE] text-[#1768AA]' : 'text-[#54708C]'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setLocalError(null);
                  setNotice(null);
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  authMode === 'register' ? 'bg-[#D5EAFE] text-[#1768AA]' : 'text-[#54708C]'
                }`}
              >
                Đăng ký mới
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('forgot');
                  setLocalError(null);
                  setNotice(null);
                }}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  authMode === 'forgot' ? 'bg-[#D5EAFE] text-[#1768AA]' : 'text-[#54708C]'
                }`}
              >
                Quên mật khẩu
              </button>
            </div>
          </div>

          {localError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-[#D71920] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{localError}</span>
            </div>
          )}

          {notice && (
            <div className="p-3.5 rounded-xl bg-[#DDF5EC] border border-[#86EFAC] text-xs sm:text-sm text-[#0F6B4B] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {authMode === 'login' && (
            <div className="space-y-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Địa chỉ Gmail</label>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Mật khẩu</label>
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {busy ? 'Đang đăng nhập...' : `Đăng nhập (${roleTab === 'student' ? 'Học sinh' : 'Giáo viên'})`}
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <span className="h-px w-full bg-[#EAF5FF]" />
                <span className="px-3 bg-white text-xs text-[#54708C] whitespace-nowrap">hoặc</span>
                <span className="h-px w-full bg-[#EAF5FF]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="w-full py-2.5 px-4 rounded-xl border border-[#D5EAFE] bg-white hover:bg-[#EAF5FF] text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer"
              >
                Đăng nhập bằng tài khoản Google
              </button>
            </div>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Họ và tên</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ví dụ: Hồ Văn Minh"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Ngày sinh</label>
                  <input
                    type="date"
                    required
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                {roleTab === 'student' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Lớp</label>
                    <select
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                    >
                      {DEFAULT_CLASS_OPTIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">
                        Lớp chủ nhiệm (hoặc Không áp dụng)
                      </label>
                      <select
                        value={homeroomClass}
                        onChange={(e) => setHomeroomClass(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                      >
                        <option value="Không áp dụng">Không áp dụng</option>
                        {DEFAULT_CLASS_OPTIONS.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Bộ môn</label>
                      <select
                        value={teacherSubject}
                        onChange={(e) => setTeacherSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                      >
                        {HIGH_SCHOOL_SUBJECTS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Số điện thoại</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="09xxxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Gmail</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Mật khẩu</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Ít nhất 6 ký tự"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Nhập lại mật khẩu</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regConfirm}
                    onChange={(e) => setRegConfirm(e.target.value)}
                    placeholder="Nhập lại mật khẩu"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                  />
                </div>
              </div>

              {roleTab === 'teacher' && (
                <p className="text-xs text-[#1768AA] bg-[#EAF5FF] p-3 rounded-xl">
                  Lưu ý: Sau khi đăng ký và xác minh Gmail, tài khoản Giáo viên sẽ ở trạng thái chờ Quản trị viên phê duyệt trước khi truy cập dữ liệu lớp.
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold disabled:opacity-60 transition-colors cursor-pointer"
              >
                {busy
                  ? 'Đang tạo tài khoản...'
                  : roleTab === 'student'
                    ? 'Đăng ký tài khoản Học sinh'
                    : 'Đăng ký tài khoản Giáo viên'}
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-sm text-[#3E5871]">
                Nhập địa chỉ Gmail đã đăng ký, hệ thống Firebase Authentication sẽ gửi liên kết đặt lại mật khẩu tới hộp thư của bạn.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#3E5871] mb-1.5">Địa chỉ Gmail</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#D5EAFE] bg-[#EAF5FF]/40 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="px-6 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Đang gửi email...' : 'Gửi liên kết đặt lại mật khẩu'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
