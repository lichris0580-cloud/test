import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './QuickNavigation.css';

interface NavigationItem {
  id: string;
  label: string;
  path: string;
  icon?: React.ReactNode;
}

const navigationItems: NavigationItem[] = [
  {
    id: 'main',
    label: '发文页面',
    path: '/',
  },
  {
    id: 'receive',
    label: '收文页面',
    path: '/receive',
  },
  {
    id: 'translate',
    label: '智能翻译',
    path: '/translate',
  },
  {
    id: 'seal-application',
    label: '用印申请',
    path: '/seal-application',
  },
  {
    id: 'comparison',
    label: '文件对比',
    path: '/comparison',
  },
  {
    id: 'settings',
    label: '个人设置',
    path: '/settings',
  },
];

export const QuickNavigation: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    // 通知父组件导航栏状态变化
    const event = new CustomEvent('navToggle', { detail: newState });
    window.dispatchEvent(event);
  };

  return (
    <div className={`quick-navigation ${isCollapsed ? 'collapsed' : ''}`}>
      <button 
        className="nav-toggle-button"
        onClick={toggleCollapse}
        title={isCollapsed ? '展开导航' : '收缩导航'}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
          {isCollapsed ? (
            <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          ) : (
            <path d="M10 4L6 8L10 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          )}
        </svg>
      </button>
      
      {!isCollapsed && (
        <div className="nav-content">
          <div className="nav-title">快速导航</div>
          <div className="nav-items">
            {navigationItems.map(item => {
              const isActive = location.pathname === item.path;
              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => handleNavigation(item.path)}
                  title={item.label}
                >
                  {item.icon && <span className="nav-icon">{item.icon}</span>}
                  <span className="nav-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

