import React, { useState } from 'react';
import { Menu, X, ShieldCheck, GraduationCap } from 'lucide-react';
import { NavTab } from '../types/edusmart';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

const MENU_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'home', label: 'TRANG CHỦ' },
  { id: 'survey', label: 'KHẢO SÁT' },
  { id: 'learning', label: 'HỌC TẬP' },
  { id: 'process5t', label: 'QUY TRÌNH 5T' },
  { id: 'support', label: 'HỖ TRỢ' },
  { id: 'progress', label: 'TIẾN ĐỘ BÀI HỌC' },
  { id: 'account', label: 'TÀI KHOẢN' },
];

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, isAdmin } = useAuth();

  const handleSelect = (tab: NavTab) => {
    onNavigate(tab);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D5EAFE] no-print">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Title */}
        <button
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C9FE0] rounded-lg px-1 py-1"
        >
          <span className="w-9 h-9 rounded-xl bg-[#1768AA] text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </span>
          <span className="font-display font-extrabold text-lg tracking-tight text-[#1768AA]">
            EDU SMART
          </span>
        </button>

        {/* Zone 2: Exact 7 Menu Links (Single-row on lg+ desktop) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1.5"
        >
          {MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`px-2 xl:px-3 py-2 text-[11px] xl:text-xs font-bold tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#1768AA] bg-[#EAF5FF]'
                    : 'text-[#3E5871] hover:text-[#1768AA] hover:bg-[#EAF5FF]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action / Admin Entry + Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              onClick={() => handleSelect('admin')}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[#D71920] text-white'
                  : 'bg-[#FEE2E2] text-[#D71920] hover:bg-[#D71920] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              QUẢN TRỊ
            </button>
          )}

          {!isAdmin && (
            <button
              onClick={() => handleSelect(user ? 'learning' : 'account')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[#4C9FE0] hover:bg-[#1768AA] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? (profile?.fullName ? profile.fullName.split(' ').slice(-2).join(' ') : 'Vào học') : 'ĐĂNG NHẬP'}
            </button>
          )}

          <button
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Đóng menu' : 'Mở menu'}
            className="sm:hidden p-2.5 rounded-lg text-[#1768AA] hover:bg-[#EAF5FF] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet / Narrow-Desktop Top Nav Strip (640px - 1023px) so all 7 links stay visible at the top */}
      <nav
        aria-label="Điều hướng chính thu gọn"
        className="hidden sm:flex lg:hidden items-center justify-start md:justify-center gap-1 border-t border-[#EAF5FF] bg-white px-4 py-1.5 overflow-x-auto"
      >
        {MENU_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`px-2.5 py-1.5 text-[11px] font-bold tracking-wide rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'text-[#1768AA] bg-[#EAF5FF]'
                  : 'text-[#3E5871] hover:text-[#1768AA] hover:bg-[#EAF5FF]/60'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Collapsible Mobile Drawer (< 640px) */}
      {mobileOpen && (
        <div className="sm:hidden border-t border-[#D5EAFE] bg-white px-4 py-3 space-y-1 shadow-md">
          {MENU_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAF5FF] text-[#1768AA]'
                    : 'text-[#3E5871] hover:bg-[#EAF5FF]/60 hover:text-[#1768AA]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {isAdmin && (
            <button
              onClick={() => handleSelect('admin')}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-[#D71920] text-white'
                  : 'bg-[#FEE2E2] text-[#D71920]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              QUẢN TRỊ HỆ THỐNG
            </button>
          )}
        </div>
      )}
    </header>
  );
};
