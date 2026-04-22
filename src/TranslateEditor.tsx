import React from 'react';
import { ReceiveEditor } from './ReceiveEditor';

// 智能翻译页面：暂时复用收文页面的整体布局和逻辑
export const TranslateEditor: React.FC = () => {
  return <ReceiveEditor enableTranslation={true} />;
};

