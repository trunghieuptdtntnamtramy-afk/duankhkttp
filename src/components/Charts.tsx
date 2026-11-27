import React from 'react';

interface ComparisonMetric {
  label: string;
  pre: number;
  post: number;
}

export const PrePostComparisonChart: React.FC<{ metrics: ComparisonMetric[] }> = ({ metrics }) => {
  const maxVal = 5;

  return (
    <div className="bg-white rounded-2xl border border-[#D5EAFE] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-bold text-[#0F2942]">Biểu đồ so sánh Trước & Sau khi sử dụng EDU SMART</h3>
          <p className="text-xs text-[#54708C] mt-0.5">Thang đánh giá từ 1.0 đến 5.0 điểm</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-[#3E5871]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#93C5FD]" />
            Trước sử dụng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#1768AA]" />
            Sau sử dụng
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {metrics.map((m) => {
          const preWidth = Math.min(100, Math.max(0, (m.pre / maxVal) * 100));
          const postWidth = Math.min(100, Math.max(0, (m.post / maxVal) * 100));
          const diff = Number((m.post - m.pre).toFixed(1));
          return (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-[#0F2942]">{m.label}</span>
                <span className="font-mono tabular-nums text-xs text-[#3E5871]">
                  Trước: <strong>{m.pre.toFixed(1)}</strong> · Sau: <strong>{m.post.toFixed(1)}</strong>
                  {m.pre > 0 && m.post > 0 && (
                    <span className={diff >= 0 ? ' text-[#0F6B4B] ml-2' : ' text-[#D71920] ml-2'}>
                      ({diff >= 0 ? `+${diff}` : diff})
                    </span>
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-3 w-full bg-[#EAF5FF] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#93C5FD] rounded-full transition-all duration-300"
                    style={{ width: `${preWidth}%` }}
                  />
                </div>
                <div className="h-3 w-full bg-[#EAF5FF] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1768AA] rounded-full transition-all duration-300"
                    style={{ width: `${postWidth}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface ProgressBarItem {
  label: string;
  count: number;
  target: number;
  colorClass: string;
}

export const ModuleProgressChart: React.FC<{ items: ProgressBarItem[] }> = ({ items }) => {
  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const pct = item.target > 0 ? Math.min(100, Math.round((item.count / item.target) * 100)) : 0;
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-[#0F2942]">{item.label}</span>
              <span className="font-mono tabular-nums text-xs text-[#54708C]">
                {item.count} hoạt động ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#EAF5FF] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${item.colorClass}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
