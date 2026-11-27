import React, { useEffect, useState } from 'react';
import {
  Compass,
  Brain,
  Bot,
  ShieldCheck,
  CheckSquare,
  ArrowRight,
  BookOpen,
  LogIn,
  ClipboardList,
  BarChart3,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { LearningModuleId, NavTab, PROCESS_5T_STEPS } from '../types/edusmart';

interface HomePageProps {
  onNavigate: (tab: NavTab) => void;
  onOpenModule: (moduleId: LearningModuleId) => void;
}

const MODULE_CARDS: Array<{
  id: LearningModuleId;
  title: string;
  subtitle: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}> = [
  {
    id: 'study-lens',
    title: '1. Study Lens',
    subtitle: 'Lập kế hoạch học tập',
    desc: 'Tạo nhiệm vụ theo môn, đặt mục tiêu, theo dõi tiến độ và ghi nhận lý do nếu chưa hoàn thành.',
    icon: Compass,
    iconBg: 'bg-[#D5EAFE]',
    iconColor: 'text-[#1768AA]',
  },
  {
    id: 'think-first',
    title: '2. Think First',
    subtitle: 'Tư duy trước khi hỏi AI',
    desc: 'Ghi lại suy nghĩ ban đầu và phương án tự giải quyết trước khi đối chiếu với AI.',
    icon: Brain,
    iconBg: 'bg-[#DDF5EC]',
    iconColor: 'text-[#0F6B4B]',
  },
  {
    id: 'ai-coach',
    title: '3. AI Coach',
    subtitle: 'Gia sư AI định hướng',
    desc: 'Hỏi đáp theo từng bước gợi mở, giải thích bản chất kiến thức và đặt câu hỏi định hướng.',
    icon: Bot,
    iconBg: 'bg-[#EAF5FF]',
    iconColor: 'text-[#4C9FE0]',
  },
  {
    id: 'verify',
    title: '4. Verify',
    subtitle: 'Kiểm chứng thông tin',
    desc: 'Đối chiếu câu trả lời AI với sách giáo khoa GDPT 2018 và giải thích lý do đồng ý hay phản biện.',
    icon: ShieldCheck,
    iconBg: 'bg-[#FEE2E2]',
    iconColor: 'text-[#D71920]',
  },
  {
    id: 'self-test',
    title: '5. Self Test',
    subtitle: 'Tự kiểm tra kiến thức',
    desc: 'Làm trắc nghiệm A/B/C/D, Đúng/Sai, trả lời ngắn; chấm điểm tự động và phát hiện phần yếu.',
    icon: CheckSquare,
    iconBg: 'bg-[#DDF5EC]',
    iconColor: 'text-[#0F6B4B]',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenModule }) => {
  const { user, profile, systemConfig } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [stats, setStats] = useState({
    tasks: 0,
    thinks: 0,
    verifies: 0,
    quizzes: 0,
  });

  useEffect(() => {
    if (!user || !user.emailVerified) {
      setStats({ tasks: 0, thinks: 0, verifies: 0, quizzes: 0 });
      return;
    }

    const unsubs: Array<() => void> = [];
    const uid = user.uid;

    unsubs.push(
      onSnapshot(query(collection(db, 'studyTasks'), where('userId', '==', uid)), (s) =>
        setStats((p) => ({ ...p, tasks: s.size }))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'thinkLogs'), where('userId', '==', uid)), (s) =>
        setStats((p) => ({ ...p, thinks: s.size }))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'verifications'), where('userId', '==', uid)), (s) =>
        setStats((p) => ({ ...p, verifies: s.size }))
      )
    );
    unsubs.push(
      onSnapshot(query(collection(db, 'quizResults'), where('userId', '==', uid)), (s) =>
        setStats((p) => ({ ...p, quizzes: s.size }))
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [user]);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* 1. Institutional Identity Header */}
      <section className="bg-white rounded-3xl border border-[#D5EAFE] px-6 py-6 sm:px-10 sm:py-8 text-center">
        <p className="text-xs sm:text-sm font-bold tracking-wider text-[#1768AA] uppercase">
          SỞ GIÁO DỤC VÀ ĐÀO TẠO THÀNH PHỐ ĐÀ NẴNG
        </p>
        <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-[#0F2942] uppercase mt-1">
          TRƯỜNG PHỔ THÔNG DÂN TỘC NỘI TRÚ TRUNG HỌC PHỔ THÔNG QUẢNG NAM
        </h2>
        <div className="mt-5 inline-flex flex-col items-center">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-snug py-1 text-[#1768AA]">
            KHÔNG GIAN TỰ HỌC SỐ
          </h1>
          <span className="w-24 h-1 rounded-full bg-[#4C9FE0] mt-2.5" />
          <p className="text-xs sm:text-sm font-bold tracking-wider text-[#1768AA]/85 mt-3">
            HỌC TẬP CHỦ ĐỘNG – TƯ DUY ĐỘC LẬP – SỬ DỤNG AI CÓ TRÁCH NHIỆM.
          </p>
        </div>

        {systemConfig.announcementBanner && (
          <div className="mt-4 max-w-3xl mx-auto px-4 py-2.5 rounded-xl bg-[#EAF5FF] text-xs sm:text-sm font-medium text-[#1768AA]">
            {systemConfig.announcementBanner}
          </div>
        )}
      </section>

      {/* 2. Highlighted Red Quote from President Ho Chi Minh */}
      <section aria-label="Lời dạy của Chủ tịch Hồ Chí Minh">
        <div className="bg-white rounded-2xl border border-[#D5EAFE] shadow-sm px-6 py-6 sm:px-10 sm:py-7 text-center max-w-4xl mx-auto">
          <blockquote className="text-[#D71920] italic text-base sm:text-xl leading-relaxed font-medium">
            “Trong cách học phải lấy tự học làm cốt. Học ở trường, trong sách vở, học lẫn nhau và học dân.”
          </blockquote>
          <p className="mt-3 text-[#D71920] font-bold uppercase tracking-wider text-sm sm:text-base">
            — CHỦ TỊCH HỒ CHÍ MINH —
          </p>
        </div>
      </section>

      {/* 3, 4, 5, 6. Welcome Banner + Intro + Primary CTAs */}
      <section className="bg-white rounded-3xl border border-[#D5EAFE] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2942] leading-snug text-balance">
              Nền tảng hỗ trợ tự học có định hướng bằng AI dành cho học sinh nội trú
            </h2>
            <p className="text-sm sm:text-base text-[#3E5871] leading-relaxed">
              “Đồng hành cùng học sinh nội trú trên hành trình tự học chủ động, tư duy độc lập và chinh phục tri thức.”
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => onNavigate('learning')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                BẮT ĐẦU HỌC TẬP
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigate('account')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-sm font-bold transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                {user ? `TÀI KHOẢN (${profile?.fullName || 'Hồ sơ'})` : 'ĐĂNG NHẬP'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[360px] bg-[#D5EAFE] relative">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_edusmart_banner_1795770756199.jpg"
                alt="Học sinh Trường PTDT Nội trú THPT Quảng Nam tự học với sách vở và máy tính"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#D5EAFE] to-[#DDF5EC]">
                <BookOpen className="w-14 h-14 text-[#1768AA] mb-3" />
                <p className="font-display font-bold text-[#0F2942]">Không gian tự học thông minh EDU SMART</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. Giới thiệu 5 phân hệ học tập */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2942]">5 Phân hệ Tự học Chủ động</h2>
            <p className="text-sm text-[#54708C] mt-1">
              Mỗi phân hệ tương ứng một năng lực cốt lõi giúp học sinh làm chủ tri thức thay vì phụ thuộc vào AI
            </p>
          </div>
          <button
            onClick={() => onOpenModule('textbooks')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1768AA] hover:underline cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            Mở Kho liên kết Sách giáo khoa
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {MODULE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                onClick={() => onOpenModule(card.id)}
                className="text-left bg-white rounded-2xl border border-[#D5EAFE] hover:border-[#4C9FE0] p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0F2942]">{card.title}</h3>
                    <p className="text-xs font-semibold text-[#4C9FE0] mt-0.5">{card.subtitle}</p>
                  </div>
                  <p className="text-xs text-[#3E5871] leading-relaxed">{card.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1768AA]">
                  Truy cập <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 8. Giới thiệu quy trình 5T */}
      <section className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F2942]">Quy trình Tự học 5T</h2>
            <p className="text-sm text-[#54708C] mt-1">
              Chu trình khép kín rèn luyện tư duy độc lập và sử dụng AI có trách nhiệm
            </p>
          </div>
          <button
            onClick={() => onNavigate('process5t')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-bold transition-colors cursor-pointer"
          >
            Xem sơ đồ chi tiết <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PROCESS_5T_STEPS.map((step) => (
            <div
              key={step.code}
              className="rounded-2xl bg-[#EAF5FF]/50 border border-[#D5EAFE] p-4 space-y-2"
            >
              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${step.accentBg} ${step.accentText}`}>
                {step.code}
              </span>
              <h3 className="text-sm font-bold text-[#0F2942]">{step.title.replace(`${step.code} – `, '')}</h3>
              <p className="text-xs text-[#3E5871] leading-relaxed">{step.shortDesc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. Thống kê hoạt động thực tế */}
      <section className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-[#1768AA]" />
            <h2 className="font-display text-xl font-bold text-[#0F2942]">Thống kê hoạt động học tập của bạn</h2>
          </div>
          <button
            onClick={() => onNavigate(user ? 'progress' : 'survey')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1768AA] hover:underline cursor-pointer"
          >
            <ClipboardList className="w-4 h-4" />
            {user ? 'Xem báo cáo Tiến độ bài học' : 'Thực hiện Khảo sát đầu vào'}
          </button>
        </div>

        {!user ? (
          <p className="text-sm text-[#3E5871]">
            Đăng nhập bằng tài khoản học sinh hoặc giáo viên để theo dõi số liệu nhiệm vụ Study Lens, nhật ký Think First, lượt kiểm chứng Verify và điểm Tự kiểm tra Self Test được lưu trực tiếp trên hệ thống.
          </p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#EAF5FF]/60 border border-[#D5EAFE] p-4">
              <p className="text-xs text-[#54708C] font-medium">Nhiệm vụ Study Lens</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#1768AA] mt-1">{stats.tasks}</p>
            </div>
            <div className="rounded-2xl bg-[#DDF5EC]/60 border border-[#B7E8D4] p-4">
              <p className="text-xs text-[#54708C] font-medium">Bản ghi Think First</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F6B4B] mt-1">{stats.thinks}</p>
            </div>
            <div className="rounded-2xl bg-red-50/70 border border-red-200 p-4">
              <p className="text-xs text-[#54708C] font-medium">Lượt kiểm chứng Verify</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#D71920] mt-1">{stats.verifies}</p>
            </div>
            <div className="rounded-2xl bg-[#EAF5FF]/60 border border-[#D5EAFE] p-4">
              <p className="text-xs text-[#54708C] font-medium">Bài Tự kiểm tra đã nộp</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0F2942] mt-1">{stats.quizzes}</p>
            </div>
          </div>
        )}
      </section>

      {/* 10. Chân trang */}
      <footer className="bg-white rounded-2xl border border-[#D5EAFE] px-6 py-6 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#54708C]">
        <div>
          <p className="font-bold text-[#0F2942]">
            EDU SMART · Trường Phổ thông Dân tộc Nội trú THPT Quảng Nam
          </p>
          <p className="mt-0.5">
            Sở Giáo dục và Đào tạo Thành phố Đà Nẵng · Năm học {systemConfig.academicYear}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 font-semibold text-[#1768AA]">
          <button onClick={() => onNavigate('process5t')} className="hover:underline cursor-pointer">
            Quy trình 5T
          </button>
          <button onClick={() => onNavigate('support')} className="hover:underline cursor-pointer">
            Hướng dẫn & Hỗ trợ
          </button>
          <button onClick={() => onNavigate('account')} className="hover:underline cursor-pointer">
            Tài khoản
          </button>
        </div>
      </footer>
    </div>
  );
};
