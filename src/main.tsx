import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { TextEditor } from './TextEditor';
import { ReceiveEditor } from './ReceiveEditor';
import { TranslateEditor } from './TranslateEditor';
import { SealApplicationEditor } from './SealApplicationEditor';
import { DocumentComparison } from './components/DocumentComparison';
import { ComparisonDetail } from './components/ComparisonDetail';
import { PersonalSettings } from './components/PersonalSettings';
import { QuickNavigation } from './components/QuickNavigation';
import { PasswordDialog } from './components/PasswordDialog';
import './App.css';

// 检查密码验证状态
const checkPasswordVerified = (): boolean => {
  const verified = localStorage.getItem('passwordVerified');
  const expiry = localStorage.getItem('passwordExpiry');
  
  if (!verified || verified !== 'true') {
    return false;
  }
  
  if (expiry) {
    const expiryTime = parseInt(expiry, 10);
    if (Date.now() > expiryTime) {
      // 已过期，清除验证状态
      localStorage.removeItem('passwordVerified');
      localStorage.removeItem('passwordExpiry');
      return false;
    }
  }
  
  return true;
};

// 应用布局组件
const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isNavCollapsed, setIsNavCollapsed] = useState<boolean>(false);

  // 监听导航栏收缩状态
  useEffect(() => {
    const handleNavToggle = (event: CustomEvent<boolean>) => {
      setIsNavCollapsed(event.detail);
    };
    
    window.addEventListener('navToggle' as any, handleNavToggle as EventListener);
    
    return () => {
      window.removeEventListener('navToggle' as any, handleNavToggle as EventListener);
    };
  }, []);

  return (
    <div className={`app-container ${isNavCollapsed ? 'nav-collapsed' : ''}`}>
      <QuickNavigation />
      <div className="app-content">
        {children}
      </div>
    </div>
  );
};

// 根据 URL 路径决定渲染哪个组件
const App: React.FC = () => {
  const [isPasswordVerified, setIsPasswordVerified] = useState<boolean>(false);
  
  // 检查密码验证状态
  useEffect(() => {
    const verified = checkPasswordVerified();
    setIsPasswordVerified(verified);
  }, []);

  // 如果未通过密码验证，显示密码对话框
  if (!isPasswordVerified) {
    return (
      <PasswordDialog onSuccess={() => setIsPasswordVerified(true)} />
    );
  }
  
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={
          <AppLayout>
            <TextEditor />
          </AppLayout>
        } />
        <Route path="/receive" element={
          <AppLayout>
            <ReceiveEditor enableTranslation={false} />
          </AppLayout>
        } />
        <Route path="/translate" element={
          <AppLayout>
            <TranslateEditor />
          </AppLayout>
        } />
        <Route path="/seal-application" element={
          <AppLayout>
            <SealApplicationEditor />
          </AppLayout>
        } />
        <Route path="/comparison" element={
          <AppLayout>
            <DocumentComparison />
          </AppLayout>
        } />
        <Route path="/comparison/detail" element={
          <AppLayout>
            <ComparisonDetail />
          </AppLayout>
        } />
        <Route path="/settings" element={
          <AppLayout>
            <PersonalSettings />
          </AppLayout>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);


