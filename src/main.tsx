import React from 'react';
import ReactDOM from 'react-dom/client';
import { TextEditor } from './TextEditor';
import { DocumentComparison } from './components/DocumentComparison';
import { ComparisonDetail } from './components/ComparisonDetail';

// 根据 URL 路径决定渲染哪个组件
const App: React.FC = () => {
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


