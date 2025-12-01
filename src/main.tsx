import React from 'react';
import ReactDOM from 'react-dom/client';
import { TextEditor } from './TextEditor';
import { DocumentComparison } from './components/DocumentComparison';
import { ComparisonDetail } from './components/ComparisonDetail';

// 根据 URL 路径决定渲染哪个组件
const App: React.FC = () => {
  const path = window.location.pathname;
  
  console.log('Current path:', path);
  
  // 先检查更具体的路径（详情页面）
  if (path === '/comparison/detail' || path.endsWith('/comparison/detail')) {
    console.log('Rendering ComparisonDetail');
    return <ComparisonDetail />;
  }
  
  // 再检查通用路径（对比页面）
  if (path === '/comparison' || path.includes('/comparison') || path.includes('/compare')) {
    console.log('Rendering DocumentComparison');
    return <DocumentComparison />;
  }
  
  console.log('Rendering TextEditor');
  return <TextEditor />;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);


