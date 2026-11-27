import React from 'react';
import {
  Compass,
  Brain,
  Bot,
  ShieldCheck,
  CheckSquare,
  BookOpen,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { LearningModuleId, NavTab } from '../types/edusmart';
import { VerificationGate } from '../components/VerificationGate';
import { StudyLensModule } from '../components/modules/StudyLensModule';
import { ThinkFirstModule } from '../components/modules/ThinkFirstModule';
import { AiCoachModule } from '../components/modules/AiCoachModule';
import { VerifyModule } from '../components/modules/VerifyModule';
import { SelfTestModule } from '../components/modules/SelfTestModule';
import { TextbookLibrary } from '../components/modules/TextbookLibrary';

interface LearningPageProps {
  activeModule: LearningModuleId;
  onSelectModule: (moduleId: LearningModuleId) => void;
  onNavigate: (tab: NavTab) => void;
}

const MODULES: Array<{
  id: LearningModuleId;
  name: string;
  tagline: string;
  desc: string;
  stepTag: string;
  icon: React.FC<{ className?: string }>;
  cardBg: string;
  iconBg: string;
  iconText: string;
  btnClass: string;
}> = [
  {
    id: 'study-lens',
    name: '1. STUDY LENS – LẬP KẾ HOẠCH HỌC TẬP',
    tagline: 'Tạo nhiệm vụ, đặt mục tiêu, theo dõi tiến độ',
    desc: 'Xác định môn học, thời hạn hoàn thành, đánh dấu tiến độ và ghi nhận lý do nếu chưa hoàn thành.',
    stepTag: 'Bước T1 · Tự định hướng',
    icon: Compass,
    cardBg: 'bg-white border-[#D5EAFE]',
    iconBg: 'bg-[#D5EAFE]',
    iconText: 'text-[#1768AA]',
    btnClass: 'bg-[#1768AA] hover:bg-[#12548A] text-white',
  },
  {
    id: 'think-first',
    name: '2. THINK FIRST – TƯ DUY TRƯỚC KHI HỎI AI',
    tagline: 'Bảo toàn suy nghĩ ban đầu trước khi tham khảo AI',
    desc: 'Nhập câu hỏi, tự ghi phương án giải quyết, lưu cố định rồi đối chiếu với nhận xét gợi mở từ AI.',
    stepTag: 'Bước T2 · Tự suy nghĩ',
    icon: Brain,
    cardBg: 'bg-white border-[#B7E8D4]',
    iconBg: 'bg-[#DDF5EC]',
    iconText: 'text-[#0F6B4B]',
    btnClass: 'bg-[#0F6B4B] hover:bg-[#0b5239] text-white',
  },
  {
    id: 'ai-coach',
    name: '3. AI COACH – GIA SƯ AI',
    tagline: 'Hỏi đáp định hướng từng bước với Gemini',
    desc: 'Gia sư AI giải thích kiến thức, gợi ý từng bước và đặt câu hỏi mở để học sinh tự tìm lời giải.',
    stepTag: 'Bước T3 · Tương tác AI',
    icon: Bot,
    cardBg: 'bg-white border-[#D5EAFE]',
    iconBg: 'bg-[#EAF5FF]',
    iconText: 'text-[#4C9FE0]',
    btnClass: 'bg-[#4C9FE0] hover:bg-[#1768AA] text-white',
  },
  {
    id: 'verify',
    name: '4. VERIFY – KIỂM CHỨNG THÔNG TIN',
    tagline: 'Đối chiếu câu trả lời AI với Sách giáo khoa',
    desc: 'Chọn luận điểm từ AI, đối chiếu SGK GDPT 2018, đánh giá độ chính xác và viết lập luận phản biện.',
    stepTag: 'Bước T4 · Thẩm định',
    icon: ShieldCheck,
    cardBg: 'bg-white border-red-200',
    iconBg: 'bg-[#FEE2E2]',
    iconText: 'text-[#D71920]',
    btnClass: 'bg-[#D71920] hover:bg-[#b5141a] text-white',
  },
  {
    id: 'self-test',
    name: '5. SELF TEST – TỰ KIỂM TRA',
    tagline: 'Trắc nghiệm, Đúng/Sai, Trả lời ngắn & Thống kê điểm yếu',
    desc: 'Chấm điểm tự động, xem giải thích chi tiết, thống kê kiến thức còn yếu và nhận gợi ý ôn tập.',
    stepTag: 'Bước T5 · Tự đánh giá',
    icon: CheckSquare,
    cardBg: 'bg-white border-[#B7E8D4]',
    iconBg: 'bg-[#DDF5EC]',
    iconText: 'text-[#0F6B4B]',
    btnClass: 'bg-[#0F6B4B] hover:bg-[#0b5239] text-white',
  },
];

export const LearningPage: React.FC<LearningPageProps> = ({
  activeModule,
  onSelectModule,
  onNavigate,
}) => {
  const currentMeta = MODULES.find((m) => m.id === activeModule);

  return (
    <div className="space-y-6">
      {/* Header & Quick Switcher */}
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F2942]">
              {activeModule === 'hub'
                ? 'Không gian Học tập – 5 Phân hệ EDU SMART'
                : activeModule === 'textbooks'
                  ? 'Kho liên kết Sách giáo khoa & Học liệu'
                  : currentMeta?.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#54708C] mt-1">
              {activeModule === 'hub'
                ? 'Chọn một phân hệ theo đúng quy trình 5T hoặc mở Kho liên kết Sách giáo khoa bên dưới'
                : activeModule === 'textbooks'
                  ? 'Thư viện học liệu chia theo Khối 10, 11, 12 và từng môn học do Quản trị viên cập nhật'
                  : currentMeta?.tagline}
            </p>
          </div>

          {activeModule !== 'hub' && (
            <button
              onClick={() => onSelectModule('hub')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại 5 phân hệ
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EAF5FF]">
          <button
            onClick={() => onSelectModule('hub')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeModule === 'hub' ? 'bg-[#1768AA] text-white' : 'bg-[#EAF5FF]/60 text-[#3E5871] hover:text-[#1768AA]'
            }`}
          >
            Tổng quan 5 phân hệ
          </button>
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => onSelectModule(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                activeModule === m.id ? 'bg-[#1768AA] text-white' : 'bg-[#EAF5FF]/60 text-[#3E5871] hover:text-[#1768AA]'
              }`}
            >
              {m.name.split(' – ')[0]}
            </button>
          ))}
          <button
            onClick={() => onSelectModule('textbooks')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              activeModule === 'textbooks' ? 'bg-[#1768AA] text-white' : 'bg-[#DDF5EC] text-[#0F6B4B]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Kho SGK
          </button>
        </div>
      </div>

      {/* Hub View: 5 Big Cards + Textbook Library Banner */}
      {activeModule === 'hub' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.id}
                  className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${mod.cardBg}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className={`w-12 h-12 rounded-2xl ${mod.iconBg} ${mod.iconText} flex items-center justify-center`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-semibold text-[#54708C]">{mod.stepTag}</span>
                    </div>
                    <h2 className="text-base font-bold text-[#0F2942]">{mod.name}</h2>
                    <p className="text-sm text-[#3E5871] leading-relaxed">{mod.desc}</p>
                  </div>

                  <button
                    onClick={() => onSelectModule(mod.id)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${mod.btnClass}`}
                  >
                    Truy cập phân hệ
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}

            <div className="rounded-2xl border border-[#D5EAFE] bg-white p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF5FF] text-[#1768AA] flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold text-[#54708C]">Học liệu GDPT 2018</span>
                </div>
                <h2 className="text-base font-bold text-[#0F2942]">KHO LIÊN KẾT SÁCH GIÁO KHOA</h2>
                <p className="text-sm text-[#3E5871] leading-relaxed">
                  Tra cứu sách giáo khoa và tài liệu tham khảo theo Khối 10, 11, 12 và từng môn học do Quản trị viên cập nhật.
                </p>
              </div>
              <button
                onClick={() => onSelectModule('textbooks')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#EAF5FF] hover:bg-[#D5EAFE] text-[#1768AA] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Mở thư viện học liệu
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModule === 'textbooks' && <TextbookLibrary />}

      {activeModule !== 'hub' && activeModule !== 'textbooks' && (
        <VerificationGate onNavigate={onNavigate}>
          {activeModule === 'study-lens' && <StudyLensModule />}
          {activeModule === 'think-first' && <ThinkFirstModule />}
          {activeModule === 'ai-coach' && <AiCoachModule />}
          {activeModule === 'verify' && <VerifyModule />}
          {activeModule === 'self-test' && <SelfTestModule />}
        </VerificationGate>
      )}
    </div>
  );
};
