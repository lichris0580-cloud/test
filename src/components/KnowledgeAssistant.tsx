import React, { useState, useRef, useEffect } from 'react';
import './KnowledgeAssistant.css';

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  isGenerating?: boolean;
  references?: Array<{ title: string; url?: string }>;
  isLiked?: boolean;
  isDisliked?: boolean;
}

interface KnowledgeAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  buttonPosition?: { x: number; y: number };
}

const SUGGESTED_QUESTIONS = [
  '如何配置发文信息',
  '如何对比文件的不同版本差异',
  '如何配置用户角色及权限',
  'Q234...'
];

const AI_MODELS = [
  { id: 'deepseek-v3', name: 'Deepseek-V3' },
  { id: 'qwen3-32b', name: 'Qwen3-32B' }
];

const KNOWLEDGE_BASES = [
  { id: 'all', name: '全部知识库' }
];

const FILTER_OPTIONS = [
  { id: 'terminology', label: '行业术语' },
  { id: 'regulations', label: '规章制度' },
  { id: 'processes', label: '业务流程' }
];

// 将内容按段落分割，并在段落末尾添加序号标记
const MessageContentWithNumbers: React.FC<{ content: string }> = ({ content }) => {
  // 按换行符分割内容
  const paragraphs = content.split('\n').filter(p => p.trim());
  const processedParagraphs: React.ReactNode[] = [];
  let referenceIndex = 1;

  paragraphs.forEach((paragraph, index) => {
    // 检查是否是标题（以#开头或包含"："且较短）
    const isTitle = paragraph.trim().startsWith('#') || 
                   (paragraph.includes('：') && paragraph.length < 50) ||
                   paragraph.trim().endsWith('：') ||
                   paragraph.trim().endsWith(':');
    
    // 检查是否是列表项（以数字开头）
    const isListItem = /^\d+[\.、]/.test(paragraph.trim());
    
    // 如果不是标题和列表项，且段落较长，添加序号标记
    if (!isTitle && !isListItem && paragraph.trim().length > 20) {
      processedParagraphs.push(
        <React.Fragment key={index}>
          {paragraph}
          <span className="reference-marker">{referenceIndex}</span>
        </React.Fragment>
      );
      referenceIndex++;
    } else {
      processedParagraphs.push(
        <React.Fragment key={index}>
          {paragraph}
        </React.Fragment>
      );
    }
    
    // 如果不是最后一段，添加换行
    if (index < paragraphs.length - 1) {
      processedParagraphs.push(<br key={`br-${index}`} />);
    }
  });

  return <div className="message-content-text">{processedParagraphs}</div>;
};

export const KnowledgeAssistant: React.FC<KnowledgeAssistantProps> = ({
  isOpen,
  onClose,
  buttonPosition = { x: 0, y: 0 }
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [selectedModel, setSelectedModel] = useState(AI_MODELS[0].id);
  const [selectedKnowledgeBase, setSelectedKnowledgeBase] = useState(KNOWLEDGE_BASES[0].id);
  const [selectedFilters, setSelectedFilters] = useState<Set<string>>(new Set());
  const [isGenerating, setIsGenerating] = useState(false);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showKnowledgeBaseDropdown, setShowKnowledgeBaseDropdown] = useState(false);
  const [messageLikes, setMessageLikes] = useState<Record<string, { liked: boolean; disliked: boolean }>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const knowledgeBaseDropdownRef = useRef<HTMLDivElement>(null);
  const streamIntervalRef = useRef<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // 滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 点击外部关闭下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
        setShowModelDropdown(false);
      }
      if (knowledgeBaseDropdownRef.current && !knowledgeBaseDropdownRef.current.contains(event.target as Node)) {
        setShowKnowledgeBaseDropdown(false);
      }
    };

    if (showModelDropdown || showKnowledgeBaseDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showModelDropdown, showKnowledgeBaseDropdown]);

  // 处理建议问题点击
  const handleSuggestedQuestion = (question: string) => {
    setInputValue(question);
    handleSend(question);
  };

  // 发送消息
  const handleSend = async (text?: string) => {
    const messageText = text || inputValue.trim();
    if (!messageText || isGenerating) return;

    // 添加用户消息
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: messageText
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsGenerating(true);

    // 添加AI回复占位符
    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      type: 'assistant',
      content: '开始处理...',
      isGenerating: true
    };

    setMessages(prev => [...prev, assistantMessage]);

    // 模拟AI回复（流式输出效果）
    const { content: mockResponse, references } = getMockResponse(messageText);
    let currentIndex = 0;
    
    // 清除之前的 interval（如果有）
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
    }
    
    const streamInterval = setInterval(() => {
      if (currentIndex < mockResponse.length) {
        const chunk = mockResponse.substring(0, currentIndex + 1);
        setMessages(prev => prev.map(msg => 
          msg.id === assistantMessage.id 
            ? { ...msg, content: chunk, isGenerating: true }
            : msg
        ));
        currentIndex++;
      } else {
        clearInterval(streamInterval);
        streamIntervalRef.current = null;
        setMessages(prev => prev.map(msg => 
          msg.id === assistantMessage.id 
            ? { ...msg, content: mockResponse, isGenerating: false, references }
            : msg
        ));
        setIsGenerating(false);
      }
    }, 30); // 每30ms输出一个字符，模拟流式效果
    
    streamIntervalRef.current = streamInterval;
  };

  // 复制消息内容
  const handleCopy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      // 可以添加一个提示
      alert('内容已复制到剪贴板');
    } catch (err) {
      console.error('复制失败:', err);
      alert('复制失败，请手动复制');
    }
  };

  // 点赞/点踩
  const handleLike = (messageId: string) => {
    setMessageLikes(prev => {
      const current = prev[messageId] || { liked: false, disliked: false };
      return {
        ...prev,
        [messageId]: {
          liked: !current.liked,
          disliked: false
        }
      };
    });
  };

  const handleDislike = (messageId: string) => {
    setMessageLikes(prev => {
      const current = prev[messageId] || { liked: false, disliked: false };
      return {
        ...prev,
        [messageId]: {
          liked: false,
          disliked: !current.disliked
        }
      };
    });
  };

  // 根据问题生成模拟回复
  const getMockResponse = (question: string): { content: string; references: Array<{ title: string; url?: string }> } => {
    if (question.includes('配置发文信息') || question.includes('发文') || question.includes('审批流程')) {
      return {
        content: `发文审批流程说明

为规范公文管理,提高办文效率,确保文件内容合规、程序严谨,特制定本虚拟发文流程。本流程适用于XX单位所有以正式红头文件形式对外发布的通知、决定、函件等。

流程步骤：拟稿、科室初审、法规合规审查、分管领导审核、办公室核稿与编号、主要领导签发印发与归档、公开发布。


1. **进入发文管理模块**
   - 在OA系统主界面，点击"发文管理"菜单
   - 选择"新建发文"或"发文配置"

2. **填写基本信息**
   - 标题：输入文件标题
   - 文种：选择通知、决定、意见等
   - 紧急程度：选择普通、紧急或特急
   - 密级：根据文件内容选择相应密级

3. **设置发文类型**
   - 选择一级类型（如：红头文件、普通文件）
   - 选择二级类型（如：公司发文、部门发文）
   - 确定发文层级（公司级或部门级）

4. **配置收文信息**
   - 主送：选择或输入主送单位
   - 抄送：选择或输入抄送单位
   - 分发范围：设置文件分发范围

5. **上传附件**
   - 点击"上传附件"按钮
   - 选择需要附加的文件
   - 确认附件信息无误

6. **提交审核**
   - 检查所有信息无误后
   - 点击"保存草稿"或"提交审核"
   - 等待审核通过后即可正式发文

如有疑问，可联系系统管理员或查看操作手册。`,
        references: [
          { title: '《平台发文操作指南(V3.2)》', url: '#' },
          { title: '《发文流程常见问题解答(FAQ)》', url: '#' },
          { title: '《公文格式规范标准》', url: '#' },
          { title: '《审批流程管理制度》', url: '#' }
        ]
      };
    } else if (question.includes('版本差异') || question.includes('对比')) {
      return {
        content: `对比文件不同版本差异的方法：


1. **打开文件版本管理**
   - 在文件列表中，找到需要对比的文件
   - 点击文件右侧的"版本历史"按钮
   - 系统会显示该文件的所有历史版本

2. **选择对比版本**
   - 在版本列表中，勾选需要对比的两个版本
   - 点击"对比版本"按钮
   - 系统会自动生成对比视图

3. **查看差异内容**
   - **新增内容**：以绿色背景高亮显示
   - **删除内容**：以红色删除线标记
   - **修改内容**：同时显示原内容和修改后内容
   - **未变更内容**：正常显示

4. **使用对比工具**
   - 可以逐行查看差异
   - 支持按段落、章节筛选差异
   - 可以导出对比报告

5. **恢复历史版本**
   - 如需恢复到某个历史版本
   - 点击对应版本的"恢复"按钮
   - 确认后即可恢复

提示：建议定期保存重要文件的版本，以便后续对比和恢复。`,
        references: [
          { title: '文件版本管理指南', url: '#' },
          { title: '版本对比功能说明', url: '#' }
        ]
      };
    } else if (question.includes('角色') || question.includes('权限')) {
      return {
        content: `配置用户角色及权限的步骤：


1. **进入权限管理**
   - 以系统管理员身份登录
   - 进入"系统设置" > "权限管理"
   - 选择"角色管理"或"用户权限"

2. **创建角色**
   - 点击"新建角色"按钮
   - 输入角色名称（如：部门负责人、普通员工）
   - 设置角色描述

3. **配置角色权限**
   - **模块权限**：勾选可访问的功能模块
     - 发文管理
     - 收文管理
     - 会议管理
     - 任务督办
   - **操作权限**：设置具体操作权限
     - 查看、新建、编辑、删除
     - 审核、审批、归档
   - **数据权限**：设置数据访问范围
     - 全部数据、本部门数据、仅本人数据

4. **分配用户角色**
   - 在"用户管理"中，选择目标用户
   - 点击"分配角色"
   - 选择已创建的角色
   - 确认分配

5. **权限继承**
   - 支持角色权限继承
   - 子角色可继承父角色的基础权限
   - 可在此基础上添加额外权限

6. **权限测试**
   - 使用测试账号登录
   - 验证权限配置是否正确
   - 确保权限边界清晰

注意事项：
- 遵循最小权限原则
- 定期审查和更新权限配置
- 重要权限变更需审批备案`,
        references: [
          { title: '权限管理操作手册', url: '#' },
          { title: '角色权限配置指南', url: '#' },
          { title: '权限安全最佳实践', url: '#' }
        ]
      };
    } else {
      return {
        content: `关于您的问题，我为您提供以下解答：


根据OA系统的相关功能，您可以按照以下步骤进行操作：

1. **查找相关功能模块**
   - 在系统主界面查找对应功能入口
   - 查看系统帮助文档
   - 联系系统管理员获取指导

2. **参考操作手册**
   - 系统内置了详细的操作指南
   - 可以搜索关键词查找相关内容
   - 查看常见问题解答

3. **获取技术支持**
   - 如遇到具体问题，可提交工单
   - 联系技术支持团队
   - 参加系统培训课程

如果您能提供更具体的问题描述，我可以为您提供更精准的解答。`,
        references: [
          { title: 'OA系统使用手册', url: '#' },
          { title: '常见问题解答', url: '#' }
        ]
      };
    }
  };

  // 停止生成
  const handleStop = () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setIsGenerating(false);
    setMessages(prev => prev.map(msg => 
      msg.isGenerating ? { ...msg, content: msg.content || '生成已停止', isGenerating: false } : msg
    ));
  };

  // 切换筛选选项
  const handleToggleFilter = (filterId: string) => {
    setSelectedFilters(prev => {
      const newSet = new Set(prev);
      if (newSet.has(filterId)) {
        newSet.delete(filterId);
      } else {
        newSet.add(filterId);
      }
      return newSet;
    });
  };

  // 获取当前选中的模型名称
  const getCurrentModelName = () => {
    return AI_MODELS.find(m => m.id === selectedModel)?.name || 'Deepseek-V3';
  };

  // 获取当前选中的知识库名称
  const getCurrentKnowledgeBaseName = () => {
    return KNOWLEDGE_BASES.find(kb => kb.id === selectedKnowledgeBase)?.name || '全部知识库';
  };


  // 计算弹框位置（在按钮旁边）
  useEffect(() => {
    if (!isOpen || !panelRef.current) return;
    
    const button = document.querySelector('.knowledge-assistant-float-button') as HTMLElement;
    if (!button) return;
    
    const buttonRect = button.getBoundingClientRect();
    const panel = panelRef.current;
    const panelWidth = 480;
    const panelHeight = 780; // 增加30%: 600 * 1.3 = 780
    const spacing = 12;
    
    // 计算弹框位置
    let left = buttonRect.right + spacing;
    let top = buttonRect.top;
    
    // 如果右侧空间不够，放在左侧
    if (left + panelWidth > window.innerWidth - 24) {
      left = buttonRect.left - panelWidth - spacing;
    }
    
    // 如果左侧也不够，放在按钮下方
    if (left < 24) {
      left = buttonRect.left;
      top = buttonRect.bottom + spacing;
    }
    
    // 确保不超出视口
    if (left + panelWidth > window.innerWidth - 24) {
      left = window.innerWidth - panelWidth - 24;
    }
    if (left < 24) {
      left = 24;
    }
    
    if (top + panelHeight > window.innerHeight - 24) {
      top = window.innerHeight - panelHeight - 24;
    }
    if (top < 24) {
      top = 24;
    }
    
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }, [isOpen, buttonPosition]);

  // 点击外部关闭
  useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current && !panelRef.current.contains(target)) {
        const button = document.querySelector('.knowledge-assistant-float-button');
        if (button && !button.contains(target)) {
          onClose();
        }
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      ref={panelRef}
      className="knowledge-assistant-panel"
    >
      {/* Header */}
      <div className="knowledge-assistant-header">
          <h3 className="knowledge-assistant-title">知识助手</h3>
          <button className="knowledge-assistant-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="knowledge-assistant-content">
          {messages.length === 0 ? (
            <div className="knowledge-assistant-welcome">
              <div className="assistant-avatar">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="m21 21.5v2c0 .276-.224.5-.5.5s-.5-.224-.5-.5v-2c0-1.93-1.57-3.5-3.5-3.5h-9c-1.93 0-3.5 1.57-3.5 3.5v2c0 .276-.224.5-.5.5s-.5-.224-.5-.5v-2c0-2.481 2.019-4.5 4.5-4.5h9c2.481 0 4.5 2.019 4.5 4.5zm1-14v3c0 .827-.673 1.5-1.5 1.5h-.776c-.621 1.742-2.271 3-4.224 3h-7c-1.953 0-3.602-1.258-4.224-3h-.776c-.827 0-1.5-.673-1.5-1.5v-3c0-.827.673-1.5 1.5-1.5h.551c.252-2.244 2.139-4 4.449-4h3v-1.5c0-.276.224-.5.5-.5s.5.224.5.5v1.5h3c2.31 0 4.197 1.756 4.449 4h.551c.827 0 1.5.673 1.5 1.5zm-17.949 3.5c-.019-.166-.051-.329-.051-.5v-3.5h-.5c-.275 0-.5.225-.5.5v3c0 .275.225.5.5.5zm14.949-.5v-4c0-1.93-1.57-3.5-3.5-3.5h-7c-1.93 0-3.5 1.57-3.5 3.5v4c0 1.93 1.57 3.5 3.5 3.5h7c1.93 0 3.5-1.57 3.5-3.5zm2-3c0-.275-.225-.5-.5-.5h-.5v3.5c0 .171-.032.334-.051.5h.551c.275 0 .5-.225.5-.5zm-6-2.5c-.276 0-.5.224-.5.5v6c0 .276.224.5.5.5s.5-.224.5-.5v-6c0-.276-.224-.5-.5-.5zm-2.013 6.402c.062.269-.104.537-.374.601-.263.062-.538-.102-.601-.374l-.38-1.629h-2.265l-.38 1.629c-.063.27-.328.439-.601.374-.27-.063-.437-.332-.374-.601l1.269-5.434c.136-.58.626-.969 1.219-.969s1.083.389 1.219.968l1.269 5.435zm-1.588-2.402-.655-2.805c-.039-.17-.17-.195-.244-.195s-.205.025-.244.196l-.655 2.804z" fill="#4a90e2"/>
                </svg>
              </div>
              <div className="welcome-text">
                <p className="welcome-greeting">您好,我是OA系统小助手</p>
                <p className="welcome-description">我可以为您提供规章制度、业务流程等咨询服务</p>
              </div>
              <div className="suggested-questions">
                <p className="suggested-questions-title">您是否想问</p>
                <div className="suggested-questions-list">
                  {SUGGESTED_QUESTIONS.map((question, index) => (
                    <button
                      key={index}
                      className="suggested-question-item"
                      onClick={() => handleSuggestedQuestion(question)}
                    >
                      <span>{question}</span>
                      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="messages-container">
              {messages.map((message) => {
                const likes = messageLikes[message.id] || { liked: false, disliked: false };
                return (
                  <div
                    key={message.id}
                    className={`message ${message.type === 'user' ? 'message-user' : 'message-assistant'}`}
                  >
                    <div className="message-bubble">
                      {message.isGenerating && (
                        <svg className="generating-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="18.85" strokeDashoffset="18.85" fill="none" opacity="0.3"/>
                          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="18.85" strokeDashoffset="9.42" fill="none"/>
                        </svg>
                      )}
                      <div className="message-content">
                        <MessageContentWithNumbers content={message.content} />
                        {message.type === 'assistant' && !message.isGenerating && message.references && message.references.length > 0 && (
                          <div className="message-references">
                            <div className="references-title">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M7.835,16.17c-.23-.23-.446-.482-.641-.748-.325-.446-.227-1.072,.22-1.397,.446-.325,1.071-.227,1.397,.219,.129,.178,.274,.349,.437,.511,.803,.803,1.87,1.245,3.005,1.245s2.203-.442,3.005-1.245l5.5-5.5c1.657-1.657,1.657-4.354,0-6.011s-4.354-1.657-6.011,0l-1.058,1.058c-.391,.391-1.023,.391-1.414,0s-.391-1.023,0-1.414l1.058-1.058c2.437-2.438,6.402-2.438,8.839,0,2.437,2.437,2.437,6.402,0,8.839l-5.5,5.5c-1.18,1.181-2.75,1.831-4.419,1.831s-3.239-.65-4.418-1.83Zm-1.582,7.83c1.67,0,3.239-.65,4.419-1.831l1.058-1.058c.391-.39,.391-1.023,0-1.414-.39-.391-1.023-.39-1.414,0l-1.059,1.058c-.803,.803-1.87,1.245-3.005,1.245s-2.202-.442-3.005-1.245-1.245-1.87-1.245-3.005,.442-2.203,1.245-3.005l5.5-5.5c.803-.803,1.87-1.245,3.005-1.245s2.203,.442,3.005,1.245c.16,.161,.306,.332,.436,.51,.324,.447,.949,.547,1.397,.221,.447-.325,.546-.95,.221-1.397-.19-.262-.405-.513-.639-.747-1.181-1.182-2.751-1.832-4.42-1.832s-3.239,.65-4.419,1.831L1.834,13.331C.653,14.511,.003,16.081,.003,17.75c0,1.669,.65,3.239,1.831,4.419,1.18,1.181,2.749,1.831,4.419,1.831Z" fill="currentColor"/>
                              </svg>
                              参考文档
                            </div>
                            <div className="references-list">
                              {message.references.map((ref, index) => (
                                <a
                                  key={index}
                                  href={ref.url || '#'}
                                  className="reference-item"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    console.log('打开文档:', ref.title);
                                  }}
                                >
                                  <span className="reference-number">{index + 1}</span>
                                  <span className="reference-title">{ref.title}</span>
                                </a>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {message.type === 'assistant' && !message.isGenerating && (
                        <div className="message-action-buttons">
                          <button
                            className="action-button copy-button"
                            onClick={() => handleCopy(message.content)}
                            title="复制"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                              <path d="m20 20h-20v-17a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3zm-18-2h16v-15a1 1 0 0 0 -1-1h-14a1 1 0 0 0 -1 1zm20-13.816v17.816h-18v2h20v-17a3 3 0 0 0 -2-2.816z"/>
                            </svg>
                          </button>
                          <button
                            className={`action-button like-button ${likes.liked ? 'active' : ''}`}
                            onClick={() => handleLike(message.id)}
                            title="点赞"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                              <path d="M15.021,7l.336-2.041a3.044,3.044,0,0,0-4.208-3.287A3.139,3.139,0,0,0,9.582,3.225L7.717,7H3a3,3,0,0,0-3,3v9a3,3,0,0,0,3,3H22.018L24,10.963,24.016,7ZM2,19V10A1,1,0,0,1,3,9H7V20H3A1,1,0,0,1,2,19Zm20-8.3L20.33,20H9V8.909l2.419-4.9A1.07,1.07,0,0,1,13.141,3.8a1.024,1.024,0,0,1,.233.84L12.655,9H22Z"/>
                            </svg>
                          </button>
                          <button
                            className={`action-button dislike-button ${likes.disliked ? 'active' : ''}`}
                            onClick={() => handleDislike(message.id)}
                            title="点踩"
                          >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                              <path d="M24,14.214,22,3H3A3,3,0,0,0,0,6v9a3,3,0,0,0,3,3H7.712l1.914,3.879a3.038,3.038,0,0,0,5.721-1.838L15.011,18H24ZM2,15V6A1,1,0,0,1,3,5H7V16H3A1,1,0,0,1,2,15Zm20,1H12.655l.719,4.365a1.024,1.024,0,0,1-.233.84,1.071,1.071,0,0,1-1.722-.212L9,16.091V5H20.33L22,14.3Z"/>
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="knowledge-assistant-footer">
          <div className="footer-controls">
            <div className="footer-controls-bottom">
              <div className="dropdown-container" ref={modelDropdownRef}>
                <button
                  className="model-select-button"
                  onClick={() => setShowModelDropdown(!showModelDropdown)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="m20.484,4.84l-6.5-3.715c-1.225-.699-2.745-.699-3.968,0h0l-6.5,3.715c-1.243.71-2.016,2.041-2.016,3.473v7.375c0,1.432.772,2.763,2.016,3.473l6.5,3.715c.612.35,1.298.524,1.984.524s1.372-.175,1.984-.524l6.5-3.715c1.243-.711,2.016-2.041,2.016-3.473v-7.375c0-1.432-.772-2.762-2.016-3.473Zm-9.477-1.979c.613-.349,1.374-.349,1.984,0l6.492,3.71-2.556,1.461c-.139-.118-.274-.241-.434-.333l-3.001-1.723c-.922-.529-2.064-.529-2.987,0l-3,1.723c-.161.092-.296.215-.435.333l-2.556-1.461,6.492-3.71Zm-3.008,8.005l3,1.714v3.424l-2.496-1.426c-.311-.178-.504-.511-.504-.868v-2.844Zm4-.017l-2.988-1.708,2.49-1.43c.153-.088.326-.132.498-.132s.344.044.498.132l2.491,1.43-2.988,1.708Zm1,1.732l3-1.714v2.844c0,.357-.193.69-.504.868l-2.496,1.426v-3.424Zm-8.492,4.844c-.622-.355-1.008-1.021-1.008-1.736v-7.375c0-.006.002-.011.002-.016l2.57,1.468c-.033.177-.072.353-.072.537v3.409c0,1.073.579,2.071,1.512,2.604l3,1.714c.155.089.323.141.489.199v2.906l-6.492-3.71Zm15.992-1.736c0,.716-.386,1.381-1.008,1.736l-6.492,3.711v-2.907c.165-.059.333-.111.488-.199l3.001-1.714c.932-.533,1.511-1.531,1.511-2.604v-3.409c0-.183-.039-.359-.072-.537l2.57-1.468c0,.006.002.011.002.016v7.375Z" fill="currentColor"/>
                  </svg>
                  <span>{getCurrentModelName()}</span>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {showModelDropdown && (
                  <div className="dropdown-menu">
                    {AI_MODELS.map(model => (
                      <button
                        key={model.id}
                        className="dropdown-item"
                        onClick={() => {
                          setSelectedModel(model.id);
                          setShowModelDropdown(false);
                        }}
                      >
                        {model.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="dropdown-container" ref={knowledgeBaseDropdownRef}>
                <button
                  className="knowledge-base-select-button"
                  onClick={() => setShowKnowledgeBaseDropdown(!showKnowledgeBaseDropdown)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M24,3V20.611l-12,3.429L0,20.611V4c0-.95,.435-1.823,1.194-2.395,.249-.188,.523-.316,.806-.418V19.103l10,2.857,10-2.857V.187c.283,.102,.558,.23,.806,.418,.759,.572,1.194,1.445,1.194,2.395Zm-11,.371v14.263l-1,.286-1-.286V3.371c0-1.332-.895-2.519-2.251-2.903L7.08,.069c-1.571-.375-3.08,.817-3.08,2.432v15.213l8,2.286,8-2.286V2.535c0-1.597-1.477-2.785-3.037-2.442l-1.788,.393c-1.281,.366-2.176,1.553-2.176,2.885Z" fill="currentColor"/>
                  </svg>
                  <span>{getCurrentKnowledgeBaseName()}</span>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {showKnowledgeBaseDropdown && (
                  <div className="dropdown-menu knowledge-base-dropdown">
                    <div className="knowledge-base-list">
                      {KNOWLEDGE_BASES.map(kb => (
                        <button
                          key={kb.id}
                          className="dropdown-item knowledge-base-item"
                          onClick={() => {
                            setSelectedKnowledgeBase(kb.id);
                            setShowKnowledgeBaseDropdown(false);
                          }}
                        >
                          {kb.name}
                        </button>
                      ))}
                    </div>
                    <div className="dropdown-divider"></div>
                    <div className="filter-checkboxes">
                      <div className="filter-checkboxes-title">筛选条件</div>
                      {FILTER_OPTIONS.map(filter => (
                        <label key={filter.id} className="filter-checkbox">
                          <input
                            type="checkbox"
                            checked={selectedFilters.has(filter.id)}
                            onChange={() => handleToggleFilter(filter.id)}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <span>{filter.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="input-container">
            <textarea
              className="knowledge-input"
              placeholder={isGenerating ? "生成中..." : "请将您遇到的问题告诉我"}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !isGenerating) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={3}
              disabled={isGenerating}
            />
            {isGenerating ? (
              <button className="stop-button" onClick={handleStop} title="终止生成" type="button">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="3" y="3" width="10" height="10" rx="1" fill="#000000"/>
                </svg>
              </button>
            ) : (
              <button
                className="send-button"
                onClick={() => handleSend()}
                disabled={!inputValue.trim()}
                title="发送"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M2 8L14 8M10 4L14 8L10 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            )}
          </div>
        </div>
    </div>
  );
};

