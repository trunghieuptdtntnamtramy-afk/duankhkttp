import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { SurveyPage } from './pages/SurveyPage';
import { LearningPage } from './pages/LearningPage';
import { Process5TPage } from './pages/Process5TPage';
import { SupportPage } from './pages/SupportPage';
import { ProgressPage } from './pages/ProgressPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { LearningModuleId, NavTab } from './types/edusmart';
import { AlertTriangle } from 'lucide-react';

function EduSmartShell() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeModule, setActiveModule] = useState<LearningModuleId>('hub');
  const { firestoreConnected } = useAuth();

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'learning') {
      setActiveModule('hub');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenModule = (moduleId: LearningModuleId) => {
    setActiveModule(moduleId);
    setActiveTab('learning');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#EAF5FF] text-[#0F2942] flex flex-col">
      <Navbar activeTab={activeTab} onNavigate={handleNavigate} />

      {!firestoreConnected && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-medium text-amber-900 flex items-center justify-center gap-2 no-print">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            Không thể kết nối máy chủ Cloud Firestore. Vui lòng kiểm tra kết nối mạng hoặc cấu hình Firebase.
          </span>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'home' && (
          <HomePage onNavigate={handleNavigate} onOpenModule={handleOpenModule} />
        )}
        {activeTab === 'survey' && <SurveyPage onNavigate={handleNavigate} />}
        {activeTab === 'learning' && (
          <LearningPage
            activeModule={activeModule}
            onSelectModule={setActiveModule}
            onNavigate={handleNavigate}
          />
        )}
        {activeTab === 'process5t' && <Process5TPage onOpenModule={handleOpenModule} />}
        {activeTab === 'support' && <SupportPage onNavigate={handleNavigate} />}
        {activeTab === 'progress' && <ProgressPage onNavigate={handleNavigate} />}
        {activeTab === 'account' && <AccountPage onNavigate={handleNavigate} />}
        {activeTab === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <EduSmartShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
