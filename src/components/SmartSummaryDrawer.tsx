import React, { useState, useEffect, useRef } from 'react';
import { SummaryResult, SummaryGenerationStatus, QuickQuestion, TaskSuggestion } from '../types';
import { generateSummary, regenerateSummary } from '../services/summaryService';
import { KeywordSearchDialog } from './KeywordSearchDialog';
import { TaskSupervisionDialog } from './TaskSupervisionDialog';
import './SmartSummaryDrawer.css';

interface SmartSummaryDrawerProps {
  isOpen: boolean;
  content: string;
  onClose: () => void;
  onHighlightText?: (position: number, length: number) => void; // 高亮原文中的文本
  // onFillTasks?: (tasks: Array<{ taskTitle: string; taskContent: string }>) => void; // 填充任务督办表单
}

const QUICK_QUESTIONS: QuickQuestion[] = [
  { id: 'simplify', text: '请简化摘要内容' },
  { id: 'risk', text: '请补充风险提示' },
  { id: 'department', text: '请根据部门职能优化结构' }
];

export const SmartSummaryDrawer: React.FC<SmartSummaryDrawerProps> = ({
  isOpen,
  content,
  onClose,
  onHighlightText,
  // onFillTasks
}) => {
  const [status, setStatus] = useState<SummaryGenerationStatus>('idle');
  const [summaryResult, setSummaryResult] = useState<SummaryResult | null>(null);
  const [streamedText, setStreamedText] = useState<string>('');
  const [streamedPreview, setStreamedPreview] = useState<{
    basicInfo: { time?: string; subject?: string; theme?: string };
    keywords: string[];
    summaryBody: string;
    tasks: Array<{ taskTitle: string; taskContent: string }>;
  }>({ basicInfo: {}, keywords: [], summaryBody: '', tasks: [] });
  const [error, setError] = useState<string>('');
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isDisliked, setIsDisliked] = useState<boolean>(false);
  const [showQuickQuestions, setShowQuickQuestions] = useState<boolean>(false);
  const [editingKeyword, setEditingKeyword] = useState<string | null>(null);
  const [editingSummary, setEditingSummary] = useState<boolean>(false);
  const [editedKeywords, setEditedKeywords] = useState<Record<string, string>>({});
  const [editedSummaryContent, setEditedSummaryContent] = useState<string>('');
  const [conversationInput, setConversationInput] = useState<string>('');
  const [showKeywordSearchDialog, setShowKeywordSearchDialog] = useState<boolean>(false);
  const [keywordSearchKeyword, setKeywordSearchKeyword] = useState<string>('');
  const [showTaskSupervisionDialog, setShowTaskSupervisionDialog] = useState<boolean>(false);
  const [selectedTask, setSelectedTask] = useState<TaskSuggestion | null>(null);
  const [showTaskDropdown, setShowTaskDropdown] = useState<boolean>(false);
  const quickQuestionsRef = useRef<HTMLDivElement>(null);
  const taskDropdownRef = useRef<HTMLDivElement>(null);

  // 当抽屉打开时，自动开始生成摘要
  useEffect(() => {
    if (isOpen && status === 'idle' && content.trim()) {
      handleGenerate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // 点击外部关闭快捷追问下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (quickQuestionsRef.current && !quickQuestionsRef.current.contains(event.target as Node)) {
        setShowQuickQuestions(false);
      }
      if (taskDropdownRef.current && !taskDropdownRef.current.contains(event.target as Node)) {
        setShowTaskDropdown(false);
      }
    };

    if (showQuickQuestions || showTaskDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showQuickQuestions, showTaskDropdown]);

  const parseStreamedSummary = (text: string) => {
    const result = {
      basicInfo: {} as { time?: string; subject?: string; theme?: string },
      keywords: [] as string[],
      summaryBody: '',
      tasks: [] as Array<{ taskTitle: string; taskContent: string }>
    };

    if (!text) return result;

    const normalized = text.replace(/\\r\\n/g, '\\n');
    const findIndex = (marker: string) => normalized.indexOf(marker);
    const idxBasic = findIndex('基本要素：');
    const idxKeywords = findIndex('关键词：');
    const idxBody = findIndex('摘要正文：');
    const idxTasks = findIndex('督办任务建议：');

    const sliceBetween = (start: number, startMarker: string, end: number | null) => {
      const from = start + startMarker.length;
      const to = end === null ? normalized.length : end;
      return normalized.slice(from, to).trim();
    };

    // 基本要素
    if (idxBasic !== -1) {
      const end = idxKeywords !== -1 ? idxKeywords : (idxBody !== -1 ? idxBody : (idxTasks !== -1 ? idxTasks : null));
      const basicBlock = sliceBetween(idxBasic, '基本要素：', end);
      const lines = basicBlock.split('\\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        const m = line.match(/^(时间|主体|主题)[：:](.*)$/);
        if (!m) continue;
        const key = m[1];
        const value = (m[2] || '').trim();
        if (!value) continue;
        if (key === '时间') result.basicInfo.time = value;
        if (key === '主体') result.basicInfo.subject = value;
        if (key === '主题') result.basicInfo.theme = value;
      }
    }

    // 关键词（通常在一行里）
    if (idxKeywords !== -1) {
      const end = idxBody !== -1 ? idxBody : (idxTasks !== -1 ? idxTasks : null);
      const keywordBlock = sliceBetween(idxKeywords, '关键词：', end);
      // 允许多行，合并后再切分
      const merged = keywordBlock.replace(/\\n/g, ' ').trim();
      if (merged) {
        result.keywords = merged
          .split(/[、,，\\s]+/)
          .map(s => s.trim())
          .filter(Boolean)
          .slice(0, 12);
      }
    }

    // 摘要正文
    if (idxBody !== -1) {
      const end = idxTasks !== -1 ? idxTasks : null;
      result.summaryBody = sliceBetween(idxBody, '摘要正文：', end);
    }

    // 督办任务建议
    if (idxTasks !== -1) {
      const tasksBlock = sliceBetween(idxTasks, '督办任务建议：', null);
      const lines = tasksBlock.split('\\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        // 形如：1. 标题：内容
        const m = line.match(/^\\d+\\.?\\s*(.+?)[：:](.+)$/);
        if (!m) continue;
        result.tasks.push({ taskTitle: m[1].trim(), taskContent: m[2].trim() });
      }
    }

    return result;
  };

  useEffect(() => {
    if (status === 'generating') {
      setStreamedPreview(parseStreamedSummary(streamedText));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streamedText, status]);

  // 生成摘要
  const handleGenerate = async () => {
    if (status === 'generating') return;

    setStatus('generating');
    setSummaryResult(null);
    setStreamedText('');
    setStreamedPreview({ basicInfo: {}, keywords: [], summaryBody: '', tasks: [] });
    setError('');

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await generateSummary(
        content,
        (chunk) => {
          setStreamedText(chunk);
        },
        controller.signal
      );

      setStatus(response.status);
      if (response.error) {
        setError(response.error);
      } else if (response.status === 'completed') {
        setSummaryResult(response.result);
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('stopped');
      } else {
        setStatus('error');
        setError(err instanceof Error ? err.message : '生成摘要失败');
      }
    } finally {
      setAbortController(null);
    }
  };

  // 停止生成
  const handleStop = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setStatus('stopped');
  };

  // 快捷追问
  const handleQuickQuestion = async (question: QuickQuestion) => {
    setShowQuickQuestions(false);
    await handleRegenerate(question.text);
  };

  // 再次生成
  const handleRegenerate = async (instruction?: string) => {
    const inputText = instruction || conversationInput.trim();
    if (!inputText) {
      return;
    }

    setStatus('generating');
    setError('');
    setStreamedText('');
    setStreamedPreview({ basicInfo: {}, keywords: [], summaryBody: '', tasks: [] });

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await regenerateSummary(
        content,
        inputText,
        (chunk) => {
          setStreamedText(chunk);
        },
        controller.signal
      );

      setStatus(response.status);
      if (response.error) {
        setError(response.error);
      } else if (response.status === 'completed') {
        setSummaryResult(response.result);
        setConversationInput(''); // 清空输入框
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('stopped');
      } else {
        setStatus('error');
        setError(err instanceof Error ? err.message : '重新生成摘要失败');
      }
    } finally {
      setAbortController(null);
    }
  };

  // 复制全部摘要内容
  const handleCopy = () => {
    if (!summaryResult) return;

    const text = `基本要素：
${summaryResult.basicInfo.time ? `时间：${summaryResult.basicInfo.time}` : ''}
${summaryResult.basicInfo.subject ? `主体：${summaryResult.basicInfo.subject}` : ''}
${summaryResult.basicInfo.theme ? `主题：${summaryResult.basicInfo.theme}` : ''}

关键词：${summaryResult.keywords.map(k => k.text).join('、')}

摘要正文：
${summaryResult.summaryParagraphs.map(p => p.content).join('\n\n')}

督办任务建议：
${summaryResult.taskSuggestions.map((t, i) => `${i + 1}. ${t.taskTitle}：${t.taskContent}`).join('\n')}`;

    navigator.clipboard.writeText(text);
  };

  // 处理点赞
  const handleLike = () => {
    setIsLiked(!isLiked);
    if (isLiked) {
      setIsDisliked(false);
    }
  };

  // 处理点踩
  const handleDislike = () => {
    setIsDisliked(!isDisliked);
    if (isDisliked) {
      setIsLiked(false);
    }
  };

  // 任务督办 - 打开下拉菜单
  const handleTaskSupervision = () => {
    if (!summaryResult || summaryResult.taskSuggestions.length === 0) {
      alert('没有可督办的任务');
      return;
    }
    setShowTaskDropdown(!showTaskDropdown);
  };

  // 选择任务并打开表单对话框
  const handleSelectTask = (task: TaskSuggestion) => {
    setSelectedTask(task);
    setShowTaskDropdown(false);
    setShowTaskSupervisionDialog(true);
  };

  // 点击关键词（打开搜索对话框）
  const handleKeywordClick = (keyword: string) => {
    setKeywordSearchKeyword(keyword);
    setShowKeywordSearchDialog(true);
  };

  // 关键词搜索按钮点击
  const handleKeywordSearch = () => {
    setKeywordSearchKeyword('');
    setShowKeywordSearchDialog(true);
  };

  // 点击摘要段落（高亮原文）
  const handleParagraphClick = (paragraph: { position?: number; length?: number }) => {
    if (paragraph.position !== undefined && paragraph.length !== undefined && onHighlightText) {
      onHighlightText(paragraph.position, paragraph.length);
    }
  };

  // 编辑关键词
  const handleEditKeyword = (index: number, currentText: string) => {
    setEditingKeyword(`${index}`);
    setEditedKeywords(prev => ({
      ...prev,
      [`${index}`]: currentText
    }));
  };

  // 保存编辑的关键词
  const handleSaveKeyword = (_index: number) => {
    setEditingKeyword(null);
  };

  // 编辑摘要正文
  const handleEditSummary = () => {
    if (summaryResult) {
      const fullContent = summaryResult.summaryParagraphs.map(p => p.content).join('\n\n');
      setEditedSummaryContent(editedSummaryContent || fullContent);
      setEditingSummary(true);
    }
  };

  // 保存编辑的摘要正文
  const handleSaveSummary = () => {
    setEditingSummary(false);
    // 这里可以将编辑后的内容更新到summaryResult中
    // 实际项目中可能需要调用API更新
  };

  // 重置状态
  const handleClose = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setStatus('idle');
    setSummaryResult(null);
    setStreamedText('');
    setStreamedPreview({ basicInfo: {}, keywords: [], summaryBody: '', tasks: [] });
    setError('');
    setIsLiked(false);
    setIsDisliked(false);
    setEditedKeywords({});
    setEditedSummaryContent('');
    setConversationInput('');
    setEditingKeyword(null);
    setEditingSummary(false);
    onClose();
  };

  return (
    <>
      {isOpen && <div className="summary-drawer-overlay" onClick={handleClose} />}
      <div className={`summary-drawer ${isOpen ? 'open' : ''}`}>
        <div className="summary-drawer-header">
          <h2>智能摘要</h2>
          <button className="summary-drawer-close" onClick={handleClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#999" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className="summary-drawer-content">
          {status === 'error' && (
            <div className="summary-error">
              <p>生成摘要失败：{error}</p>
              <button className="retry-button" onClick={handleGenerate}>
                重试
              </button>
            </div>
          )}

          {(status === 'generating' || status === 'completed') && (
            <div className="summary-result">
              {status === 'generating' && (
                <div className="summary-generating-inline">
                  <div className="generating-status">
                    <span className="generating-status-dot"></span>
                    <span>AI生成中…</span>
                  </div>
                  <button className="stop-button" onClick={handleStop}>
                    停止生成
                  </button>
                </div>
              )}

              {/* 基本要素与重点信息 */}
              <div className="summary-section">
                <h3 className="section-title">基本要素与重点信息</h3>
                <div className="basic-info">
                  {status === 'completed' && summaryResult?.basicInfo.time && (
                    <div className="info-item">
                      <span className="info-label">时间：</span>
                      <span className="info-value">{summaryResult.basicInfo.time}</span>
                    </div>
                  )}
                  {status === 'completed' && summaryResult?.basicInfo.subject && (
                    <div className="info-item">
                      <span className="info-label">主体：</span>
                      <span className="info-value">{summaryResult.basicInfo.subject}</span>
                    </div>
                  )}
                  {status === 'completed' && summaryResult?.basicInfo.theme && (
                    <div className="info-item">
                      <span className="info-label">主题：</span>
                      <span className="info-value">{summaryResult.basicInfo.theme}</span>
                    </div>
                  )}
                  {status === 'completed' && summaryResult?.basicInfo.meetingTime && (
                    <div className="info-item">
                      <span className="info-label">会议时间：</span>
                      <span className="info-value">{summaryResult.basicInfo.meetingTime}</span>
                    </div>
                  )}
                  {status === 'completed' && summaryResult?.basicInfo.participants && summaryResult.basicInfo.participants.length > 0 && (
                    <div className="info-item">
                      <span className="info-label">参会单位：</span>
                      <span className="info-value">{summaryResult.basicInfo.participants.join('、')}</span>
                    </div>
                  )}
                  {status === 'completed' && summaryResult?.basicInfo.coreIssues && summaryResult.basicInfo.coreIssues.length > 0 && (
                    <div className="info-item">
                      <span className="info-label">核心议题：</span>
                      <span className="info-value">{summaryResult.basicInfo.coreIssues.join('、')}</span>
                    </div>
                  )}
                  {status === 'generating' && (
                    <>
                      <div className="info-item summary-placeholder">
                        <span className="info-label">时间：</span>
                        <span className="info-value">{streamedPreview.basicInfo.time || '生成中…'}</span>
                      </div>
                      <div className="info-item summary-placeholder">
                        <span className="info-label">主体：</span>
                        <span className="info-value">{streamedPreview.basicInfo.subject || '生成中…'}</span>
                      </div>
                      <div className="info-item summary-placeholder">
                        <span className="info-label">主题：</span>
                        <span className="info-value">{streamedPreview.basicInfo.theme || '生成中…'}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 关键词列表 */}
              <div className="summary-section">
                <h3 className="section-title">关键词</h3>
                <div className="keywords-list">
                  {status === 'generating' && (
                    <>
                      {(streamedPreview.keywords.length > 0 ? streamedPreview.keywords : ['生成中…', '生成中…', '生成中…']).map((k, i) => (
                        <span key={i} className="keyword-tag summary-placeholder">{k}</span>
                      ))}
                    </>
                  )}
                  {status === 'completed' && summaryResult && summaryResult.keywords.map((keyword, index) => (
                    <div key={index} className="keyword-item">
                      {editingKeyword === `${index}` ? (
                        <input
                          type="text"
                          className="keyword-edit-input"
                          value={editedKeywords[`${index}`] ?? keyword.text}
                          onChange={(e) => setEditedKeywords(prev => ({ ...prev, [`${index}`]: e.target.value }))}
                          onBlur={() => handleSaveKeyword(index)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSaveKeyword(index);
                            }
                          }}
                          autoFocus
                        />
                      ) : (
                        <>
                          <span
                            className="keyword-tag"
                            onClick={() => handleKeywordClick(editedKeywords[`${index}`] ?? keyword.text)}
                          >
                            {editedKeywords[`${index}`] ?? keyword.text}
                          </span>
                          <button
                            className="keyword-edit-button"
                            onClick={() => handleEditKeyword(index, editedKeywords[`${index}`] ?? keyword.text)}
                            title="编辑关键词"
                          >
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M11.3333 2.00001C11.5084 1.8249 11.7163 1.68605 11.9447 1.59128C12.1731 1.49651 12.4173 1.44772 12.6667 1.44772C12.916 1.44772 13.1603 1.49651 13.3887 1.59128C13.6171 1.68605 13.825 1.8249 14 2.00001C14.1751 2.17512 14.314 2.38305 14.4087 2.61144C14.5035 2.83984 14.5523 3.08409 14.5523 3.33334C14.5523 3.5826 14.5035 3.82685 14.4087 4.05524C14.314 4.28364 14.1751 4.49157 14 4.66668L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00001Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 摘要正文 */}
              <div className="summary-section">
                <div className="section-header-with-edit">
                  <h3 className="section-title">摘要正文</h3>
                  {status === 'completed' && !editingSummary && (
                    <button
                      className="summary-edit-button"
                      onClick={handleEditSummary}
                      title="编辑摘要"
                    >
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M11.3333 2.00001C11.5084 1.8249 11.7163 1.68605 11.9447 1.59128C12.1731 1.49651 12.4173 1.44772 12.6667 1.44772C12.916 1.44772 13.1603 1.49651 13.3887 1.59128C13.6171 1.68605 13.825 1.8249 14 2.00001C14.1751 2.17512 14.314 2.38305 14.4087 2.61144C14.5035 2.83984 14.5523 3.08409 14.5523 3.33334C14.5523 3.5826 14.5035 3.82685 14.4087 4.05524C14.314 4.28364 14.1751 4.49157 14 4.66668L5.00001 13.6667L1.33334 14.6667L2.33334 11L11.3333 2.00001Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  )}
                </div>
                {status === 'completed' && editingSummary ? (
                  <div className="summary-edit-container">
                    <textarea
                      className="summary-edit-input"
                      value={editedSummaryContent}
                      onChange={(e) => setEditedSummaryContent(e.target.value)}
                      rows={8}
                      autoFocus
                    />
                    <div className="summary-edit-actions">
                      <button className="save-button" onClick={handleSaveSummary}>
                        保存
                      </button>
                      <button className="cancel-button" onClick={() => setEditingSummary(false)}>
                        取消
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="summary-paragraphs">
                    {status === 'generating' && (
                      <span className="paragraph-content">
                        {streamedPreview.summaryBody || '正在生成摘要…'}
                        <span className="summary-stream-cursor">▊</span>
                      </span>
                    )}
                    {status === 'completed' && summaryResult && summaryResult.summaryParagraphs.map((paragraph, index) => {
                      const isClickable = paragraph.position !== undefined;
                      const isLast = index === summaryResult.summaryParagraphs.length - 1;
                      
                      // 如果段落可定位，按第一个句号分割
                      if (isClickable) {
                        const firstPeriodIndex = paragraph.content.indexOf('。');
                        if (firstPeriodIndex !== -1) {
                          const clickablePart = paragraph.content.substring(0, firstPeriodIndex + 1);
                          const normalPart = paragraph.content.substring(firstPeriodIndex + 1);
                          
                          return (
                            <React.Fragment key={index}>
                              <span
                                className="paragraph-content highlightable clickable"
                                onClick={() => handleParagraphClick(paragraph)}
                                style={{ color: '#1059e9', cursor: 'pointer' }}
                              >
                                {clickablePart}
                              </span>
                              {normalPart && (
                                <span className="paragraph-content" style={{ color: '#333' }}>
                                  {normalPart}
                                </span>
                              )}
                              {!isLast && (
                                <span className="paragraph-separator">{'\n\n'}</span>
                              )}
                            </React.Fragment>
                          );
                        }
                      }
                      
                      // 正常段落或没有句号的段落
                      return (
                        <React.Fragment key={index}>
                          <span
                            className={`paragraph-content ${isClickable ? 'highlightable clickable' : ''}`}
                            onClick={() => isClickable && handleParagraphClick(paragraph)}
                            style={isClickable ? { color: '#1059e9', cursor: 'pointer' } : { color: '#333' }}
                          >
                            {paragraph.content}
                          </span>
                          {!isLast && (
                            <span className="paragraph-separator">{'\n\n'}</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 督办任务建议表 */}
              {status === 'completed' && summaryResult && summaryResult.taskSuggestions.length > 0 && (
                <div className="summary-section">
                  <h3 className="section-title">督办任务建议</h3>
                  <div className="task-table">
                    <table>
                      <thead>
                        <tr>
                          <th>序号</th>
                          <th>任务标题</th>
                          <th>任务内容</th>
                          <th>文件/纪要编号</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summaryResult.taskSuggestions.map((task, index) => (
                          <tr key={task.id}>
                            <td>{index + 1}</td>
                            <td>{task.taskTitle}</td>
                            <td>{task.taskContent}</td>
                            <td>{task.documentNumber || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {status === 'generating' && streamedPreview.tasks.length > 0 && (
                <div className="summary-section">
                  <h3 className="section-title">督办任务建议</h3>
                  <div className="task-table">
                    <table>
                      <thead>
                        <tr>
                          <th>序号</th>
                          <th>任务标题</th>
                          <th>任务内容</th>
                        </tr>
                      </thead>
                      <tbody>
                        {streamedPreview.tasks.map((t, i) => (
                          <tr key={i} className="summary-placeholder">
                            <td>{i + 1}</td>
                            <td>{t.taskTitle}</td>
                            <td>{t.taskContent}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 操作按钮区域 */}
              {status === 'completed' && summaryResult && (
                <div className="summary-actions">
                <button className="action-button icon-only-button" onClick={handleCopy} title="复制">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="m20 20h-20v-17a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3zm-18-2h16v-15a1 1 0 0 0 -1-1h-14a1 1 0 0 0 -1 1zm20-13.816v17.816h-18v2h20v-17a3 3 0 0 0 -2-2.816z"/>
                  </svg>
                </button>
                <button 
                  className="action-button regenerate-action-button icon-only-button" 
                  onClick={handleGenerate}
                  title="重新生成"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12,2a10.032,10.032,0,0,1,7.122,3H16a1,1,0,0,0-1,1h0a1,1,0,0,0,1,1h4.143A1.858,1.858,0,0,0,22,5.143V1a1,1,0,0,0-1-1h0a1,1,0,0,0-1,1V3.078A11.981,11.981,0,0,0,.05,10.9a1.007,1.007,0,0,0,1,1.1h0a.982.982,0,0,0,.989-.878A10.014,10.014,0,0,1,12,2Z"/>
                    <path d="M22.951,12a.982.982,0,0,0-.989.878A9.986,9.986,0,0,1,4.878,19H8a1,1,0,0,0,1-1H9a1,1,0,0,0-1-1H3.857A1.856,1.856,0,0,0,2,18.857V23a1,1,0,0,0,1,1H3a1,1,0,0,0,1-1V20.922A11.981,11.981,0,0,0,23.95,13.1a1.007,1.007,0,0,0-1-1.1Z"/>
                  </svg>
                </button>
                <button
                  className={`action-button like-button ${isLiked ? 'active' : ''}`}
                  onClick={handleLike}
                  title="点赞"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M15.021,7l.336-2.041a3.044,3.044,0,0,0-4.208-3.287A3.139,3.139,0,0,0,9.582,3.225L7.717,7H3a3,3,0,0,0-3,3v9a3,3,0,0,0,3,3H22.018L24,10.963,24.016,7ZM2,19V10A1,1,0,0,1,3,9H7V20H3A1,1,0,0,1,2,19Zm20-8.3L20.33,20H9V8.909l2.419-4.9A1.07,1.07,0,0,1,13.141,3.8a1.024,1.024,0,0,1,.233.84L12.655,9H22Z"/>
                  </svg>
                </button>
                <button 
                  className={`action-button dislike-button ${isDisliked ? 'active' : ''}`}
                  onClick={handleDislike}
                  title="点踩"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M24,14.214,22,3H3A3,3,0,0,0,0,6v9a3,3,0,0,0,3,3H7.712l1.914,3.879a3.038,3.038,0,0,0,5.721-1.838L15.011,18H24ZM2,15V6A1,1,0,0,1,3,5H7V16H3A1,1,0,0,1,2,15Zm20,1H12.655l.719,4.365a1.024,1.024,0,0,1-.233.84,1.071,1.071,0,0,1-1.722-.212L9,16.091V5H20.33L22,14.3Z"/>
                  </svg>
                </button>
                </div>
              )}
            </div>
          )}
        </div>

        {status === 'completed' && summaryResult && (
          <div className="summary-drawer-footer">
            <div className="footer-top">
              <button className="footer-top-button keyword-search-button" onClick={handleKeywordSearch}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M7 12C9.76142 12 12 9.76142 12 7C12 4.23858 9.76142 2 7 2C4.23858 2 2 4.23858 2 7C2 9.76142 4.23858 12 7 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10.5 10.5L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span>关键词搜索</span>
              </button>
              <div className="quick-questions-container" ref={quickQuestionsRef}>
                <button
                  className="footer-top-button quick-question-button"
                  onClick={() => setShowQuickQuestions(!showQuickQuestions)}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M8 2L10 6L14 7L11 10L11.5 14L8 12L4.5 14L5 10L2 7L6 6L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span>快捷追问</span>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {showQuickQuestions && (
                  <div className="quick-questions-dropdown">
                    {QUICK_QUESTIONS.map(q => (
                      <button
                        key={q.id}
                        className="quick-question-item"
                        onClick={() => handleQuickQuestion(q)}
                      >
                        {q.text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="task-supervision-container" ref={taskDropdownRef}>
                <button
                  className="footer-top-button task-button"
                  onClick={handleTaskSupervision}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M2 4H14M2 8H14M2 12H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <span>任务督办</span>
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {showTaskDropdown && summaryResult && summaryResult.taskSuggestions.length > 0 && (
                  <div className="task-dropdown">
                    {summaryResult.taskSuggestions.map((task, index) => (
                      <button
                        key={task.id}
                        className="task-dropdown-item"
                        onClick={() => handleSelectTask(task)}
                      >
                        督办任务{index + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="footer-input-wrapper">
              <div className="footer-input-container">
                <textarea
                  className="footer-input"
                  placeholder="请输入您想优化摘要或进一步了解的问题"
                  value={conversationInput}
                  onChange={(e) => setConversationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.shiftKey) {
                      e.preventDefault();
                      handleRegenerate();
                    }
                  }}
                  rows={3}
                />
                <button
                  className="footer-send-button"
                  onClick={() => handleRegenerate()}
                  disabled={!conversationInput.trim()}
                  title="发送"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M2 8L14 8M10 4L14 8L10 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {showKeywordSearchDialog && (
          <KeywordSearchDialog
            isOpen={showKeywordSearchDialog}
            initialKeyword={keywordSearchKeyword}
            onClose={() => {
              setShowKeywordSearchDialog(false);
              setKeywordSearchKeyword('');
            }}
          />
        )}

        {showTaskSupervisionDialog && (
          <TaskSupervisionDialog
            isOpen={showTaskSupervisionDialog}
            task={selectedTask}
            onClose={() => {
              setShowTaskSupervisionDialog(false);
              setSelectedTask(null);
            }}
            onSubmit={(formData) => {
              console.log('提交任务督办表单:', formData);
              alert('任务督办表单已提交');
            }}
            onSaveDraft={(formData) => {
              console.log('保存任务督办草稿:', formData);
              alert('任务督办草稿已保存');
            }}
          />
        )}
      </div>
    </>
  );
};

