import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Đã xảy ra sự cố không mong muốn trong ứng dụng.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error && parsed.error.includes('Missing or insufficient permissions')) {
        friendly = `Không đủ quyền truy cập dữ liệu (${parsed.operationType || 'read'} tại ${parsed.path || 'hệ thống'}). Vui lòng kiểm tra trạng thái xác minh Gmail hoặc quyền tài khoản.`;
      } else if (parsed.error) {
        friendly = parsed.error;
      }
    } catch {
      if (error.message) friendly = error.message;
    }
    return { hasError: true, errorMessage: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#EAF5FF] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-[#D5EAFE] shadow-sm p-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-[#D71920] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#0F2942] mb-2">Hệ thống tạm gián đoạn</h2>
            <p className="text-sm text-[#3E5871] leading-relaxed mb-6">{this.state.errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4C9FE0] hover:bg-[#1768AA] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
