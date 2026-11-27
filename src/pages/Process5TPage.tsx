import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass } from 'lucide-react';
import { LearningModuleId, PROCESS_5T_STEPS } from '../types/edusmart';

interface Process5TPageProps {
  onOpenModule: (moduleId: LearningModuleId) => void;
}

export const Process5TPage: React.FC<Process5TPageProps> = ({ onOpenModule }) => {
  const [selectedCode, setSelectedCode] = useState<'T1' | 'T2' | 'T3' | 'T4' | 'T5'>('T1');
  const [imgFailed, setImgFailed] = useState(false);

  const activeStep = PROCESS_5T_STEPS.find((s) => s.code === selectedCode) || PROCESS_5T_STEPS[0];

  return (
    <div className="space-y-6">
      {/* Header Banner + Visual Diagram */}
      <div className="bg-white rounded-3xl border border-[#D5EAFE] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1768AA] uppercase tracking-wider">
              <Compass className="w-4 h-4" />
              Mô hình sư phạm EDU SMART
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F2942]">
              Quy trình Tự học 5T có định hướng bằng AI
            </h1>
            <p className="text-sm text-[#3E5871] leading-relaxed">
              Quy trình 5 bước giúp học sinh nội trú rèn luyện tính tự giác, phát triển tư duy độc lập trước khi tương tác với AI, kiểm chứng tri thức bằng sách giáo khoa và tự đánh giá kết quả học tập.
            </p>
          </div>

          <div className="lg:col-span-6 min-h-[220px] bg-[#EAF5FF]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/process_5t_visual_1795770757292.jpg"
                alt="Sơ đồ trực quan Quy trình 5T Tự học EDU SMART"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-6 text-sm font-semibold text-[#1768AA]">
                Sơ đồ 5 bước Tự định hướng – Tự suy nghĩ – Tương tác AI – Thẩm định – Tự đánh giá
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive 5-Step Flow Diagram */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {PROCESS_5T_STEPS.map((step, index) => {
          const isSelected = step.code === selectedCode;
          return (
            <button
              key={step.code}
              onClick={() => setSelectedCode(step.code)}
              className={`text-left rounded-2xl border p-4 transition-all cursor-pointer relative ${
                isSelected
                  ? 'bg-[#1768AA] text-white border-[#1768AA] shadow-sm'
                  : 'bg-white text-[#0F2942] border-[#D5EAFE] hover:border-[#4C9FE0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                    isSelected ? 'bg-white/20 text-white' : `${step.accentBg} ${step.accentText}`
                  }`}
                >
                  Bước {index + 1} · {step.code}
                </span>
                {index < 4 && (
                  <ArrowRight className={`hidden lg:block w-4 h-4 ${isSelected ? 'text-white/80' : 'text-[#4C9FE0]'}`} />
                )}
              </div>
              <h2 className="text-sm font-bold">{step.title.replace(`${step.code} – `, '')}</h2>
              <p className={`text-xs mt-1 leading-relaxed ${isSelected ? 'text-white/90' : 'text-[#54708C]'}`}>
                {step.shortDesc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Step Detail Panel */}
      <div className="bg-white rounded-3xl border border-[#D5EAFE] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAF5FF] pb-4">
          <div>
            <span className={`inline-block px-3 py-1 rounded-lg text-xs font-bold ${activeStep.accentBg} ${activeStep.accentText}`}>
              Phân hệ liên quan: {activeStep.moduleName}
            </span>
            <h2 className="font-display text-2xl font-bold text-[#0F2942] mt-2">{activeStep.title}</h2>
          </div>

          <button
            onClick={() => onOpenModule(activeStep.moduleId)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1768AA] hover:bg-[#12548A] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Thực hành ngay tại {activeStep.moduleName.split(' – ')[0]}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#EAF5FF]/50 border border-[#D5EAFE]">
              <h3 className="text-sm font-bold text-[#1768AA] mb-1.5">Giải thích ý nghĩa</h3>
              <p className="text-sm text-[#0F2942] leading-relaxed">{activeStep.explanation}</p>
            </div>

            <div className="p-4 rounded-2xl bg-[#DDF5EC]/50 border border-[#B7E8D4]">
              <h3 className="text-sm font-bold text-[#0F6B4B] mb-1.5">Mục tiêu cần đạt</h3>
              <p className="text-sm text-[#0F2942] leading-relaxed">{activeStep.goal}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white border border-[#D5EAFE]">
              <h3 className="text-sm font-bold text-[#0F2942] mb-2.5">Cách thực hiện từng bước</h3>
              <ul className="space-y-2">
                {activeStep.howTo.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-[#3E5871]">
                    <CheckCircle2 className="w-4 h-4 text-[#4C9FE0] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-[#EAF5FF] border border-[#D5EAFE]">
              <h3 className="text-sm font-bold text-[#1768AA] mb-1">Ví dụ minh họa thực tế</h3>
              <p className="text-sm text-[#0F2942] leading-relaxed">{activeStep.example}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
