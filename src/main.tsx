import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { TextEditor } from './TextEditor';
import { ReceiveEditor } from './ReceiveEditor';
import { DocumentComparison } from './components/DocumentComparison';
import { ComparisonDetail } from './components/ComparisonDetail';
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

// 根据 URL 路径决定渲染哪个组件
const App: React.FC = () => {
  const [isNavCollapsed, setIsNavCollapsed] = useState<boolean>(false);
  const [isPasswordVerified, setIsPasswordVerified] = useState<boolean>(false);
  
  // 获取当前路径，移除 base 路径前缀（/OA/）
  let path = window.location.pathname;
  const basePath = '/OA';
  
  // 如果路径以 base 路径开头，移除它
  if (path.startsWith(basePath)) {
    path = path.substring(basePath.length) || '/';
  }
  
  // 确保路径以 / 开头
  if (!path.startsWith('/')) {
    path = '/' + path;
  }
  
  console.log('Current path:', path);
  
  // 检查密码验证状态
  useEffect(() => {
    const verified = checkPasswordVerified();
    setIsPasswordVerified(verified);
  }, []);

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

  // 如果未通过密码验证，显示密码对话框
  if (!isPasswordVerified) {
    return (
      <PasswordDialog onSuccess={() => setIsPasswordVerified(true)} />
    );
  }
  
  // 先检查更具体的路径（详情页面）
  if (path === '/comparison/detail' || path.endsWith('/comparison/detail')) {
    console.log('Rendering ComparisonDetail');
    return (
      <div className={`app-container ${isNavCollapsed ? 'nav-collapsed' : ''}`}>
        <QuickNavigation />
        <div className="app-content">
          <ComparisonDetail />
        </div>
      </div>
    );
  }
  
  // 检查收文页面
  if (path === '/receive' || path.includes('/receive')) {
    console.log('Rendering ReceiveEditor');
    return (
      <div className={`app-container ${isNavCollapsed ? 'nav-collapsed' : ''}`}>
        <QuickNavigation />
        <div className="app-content">
          <ReceiveEditor />
        </div>
      </div>
    );
  }
  
  // 再检查通用路径（对比页面）
  if (path === '/comparison' || path.includes('/comparison') || path.includes('/compare')) {
    console.log('Rendering DocumentComparison');
    return (
      <div className={`app-container ${isNavCollapsed ? 'nav-collapsed' : ''}`}>
        <QuickNavigation />
        <div className="app-content">
          <DocumentComparison />
        </div>
      </div>
    );
  }
  
  console.log('Rendering TextEditor');
  return (
    <div className={`app-container ${isNavCollapsed ? 'nav-collapsed' : ''}`}>
      <QuickNavigation />
      <div className="app-content">
        <TextEditor />
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);


