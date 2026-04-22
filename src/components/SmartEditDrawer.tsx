import React, { useState, useRef, useEffect } from 'react';
import { DraftGenerationConfig, DraftGenerationStatus, DraftGenerationResult } from '../types';
import { generateDraft, polishText, continueText, expandText, summarizeText } from '../services/aiService';
import './SmartEditDrawer.css';

interface SmartEditDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (content: string, mode: 'replace' | 'insert') => void;
  initialMode?: 'draft' | 'polish' | 'continue' | 'expand' | 'summarize';
  selectedText?: string; // 选中的文本（用于润色等功能）
}

type EditMode = 'draft' | 'polish' | 'continue' | 'expand' | 'summarize' | null;

export const SmartEditDrawer: React.FC<SmartEditDrawerProps> = ({
  isOpen,
  onClose,
  onInsert,
  initialMode = 'draft',
  selectedText = ''
}) => {
  const [activeMode, setActiveMode] = useState<EditMode>(initialMode);
  
  // 当抽屉打开且传入新的初始模式时，更新activeMode
  React.useEffect(() => {
    if (isOpen && initialMode) {
      setActiveMode(initialMode);
      // 重置状态
      setStatus('idle');
      setGeneratedContent('');
      setError('');
      setReferenceFile(null);
      setIsLiked(false);
      setIsDisliked(false);
      setConversationInput('');
      setConversationHistory([]);
      setContentHistory([]);
      setCurrentHistoryIndex(-1);
      setShowHistoryDropdown(false);
    }
  }, [isOpen, initialMode]);
  const [config, setConfig] = useState<DraftGenerationConfig>({
    documentType: '红头文件',
    secondaryType: '公司发文',
    documentKind: '通知',
    title: '',
    theme: '',
    style: '正式',
    length: '不限',
    tone: '中性',
    additionalRequirements: '',
    insertMode: 'replace'
  });

  const [status, setStatus] = useState<DraftGenerationStatus>('idle');
  const [generatedContent, setGeneratedContent] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [isDisliked, setIsDisliked] = useState<boolean>(false);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [conversationInput, setConversationInput] = useState<string>('');
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [contentHistory, setContentHistory] = useState<string[]>([]);
  const [currentHistoryIndex, setCurrentHistoryIndex] = useState<number>(-1);
  const [showHistoryDropdown, setShowHistoryDropdown] = useState<boolean>(false);

  // 处理配置变化
  const handleConfigChange = (key: keyof DraftGenerationConfig, value: string) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  // 切换分组折叠状态
  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionId)) {
        newSet.delete(sectionId);
      } else {
        newSet.add(sectionId);
      }
      return newSet;
    });
  };

  // 处理文件选择
  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  // 处理文件变化
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      // 只取第一个文件
      setReferenceFile(files[0]);
    }
    // 重置 input，允许重复选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 删除文件
  const handleRemoveFile = () => {
    setReferenceFile(null);
    // 重置 input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // 开始生成
  const handleGenerate = async (isRegenerate: boolean = false, userInput?: string) => {
    if (status === 'generating') return;

    setStatus('generating');
    if (!isRegenerate) {
      setGeneratedContent('');
      setConversationHistory([]);
    }
    setError('');

    const controller = new AbortController();
    setAbortController(controller);

    try {
      // 如果是再次生成，将用户输入添加到对话历史
      if (isRegenerate && userInput) {
        const newHistory = [
          ...conversationHistory,
          { role: 'user' as const, content: userInput },
        ];
        setConversationHistory(newHistory);
        setConversationInput('');
      }

      const result = await generateDraft(
        config,
        (chunk) => {
          setGeneratedContent(chunk);
        },
        controller.signal,
        isRegenerate ? conversationHistory : [],
        isRegenerate && userInput ? userInput : undefined
      );

      setStatus(result.status);
      if (result.error) {
        setError(result.error);
      } else if (result.status === 'completed') {
        // 保存到历史版本
        if (isRegenerate) {
          // 再次生成：添加到历史版本
          setContentHistory(prev => {
            const newHistory = [...prev];
            // 如果当前不在最新版本，删除后面的版本
            if (currentHistoryIndex < newHistory.length - 1) {
              newHistory.splice(currentHistoryIndex + 1);
            }
            newHistory.push(result.content);
            setCurrentHistoryIndex(newHistory.length - 1);
            return newHistory;
          });
          // 添加助手回复到对话历史
          setConversationHistory(prev => [
            ...prev,
            { role: 'assistant' as const, content: result.content }
          ]);
        } else {
          // 首次生成：初始化历史版本和对话历史
          setContentHistory([result.content]);
          setCurrentHistoryIndex(0);
          setConversationHistory([
            { role: 'assistant' as const, content: result.content }
          ]);
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('stopped');
      } else {
        setStatus('error');
        setError(err instanceof Error ? err.message : '生成失败');
      }
    } finally {
      setAbortController(null);
    }
  };

  // 处理再次生成
  const handleRegenerate = () => {
    if (activeMode === 'polish') {
      // 润色模式的再次生成（必须基于对话输入）
      if (conversationInput.trim()) {
        handlePolish(conversationInput.trim());
      }
    } else if (activeMode === 'continue') {
      // 续写模式的再次生成（必须基于对话输入）
      if (conversationInput.trim()) {
        handleContinue(conversationInput.trim());
      }
    } else if (activeMode === 'expand') {
      // 扩写模式的再次生成（必须基于对话输入）
      if (conversationInput.trim()) {
        handleExpand(conversationInput.trim());
      }
    } else if (activeMode === 'summarize') {
      // 缩写模式的再次生成（必须基于对话输入）
      if (conversationInput.trim()) {
        handleSummarize(conversationInput.trim());
      }
    } else {
      if (conversationInput.trim()) {
        handleGenerate(true, conversationInput.trim());
      }
    }
  };

  // 通用的生成处理函数
  const handleGenerateContent = async (
    text: string,
    generateFn: (text: string, onProgress?: (chunk: string) => void, signal?: AbortSignal) => Promise<DraftGenerationResult>
  ) => {
    if (status === 'generating') return;

    setStatus('generating');
    setGeneratedContent('');
    setError('');

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const result = await generateFn(
        text,
        (chunk) => {
          setGeneratedContent(chunk);
        },
        controller.signal
      );

      setStatus(result.status);
      if (result.error) {
        setError(result.error);
      } else if (result.status === 'completed') {
        // 保存到历史版本
        setContentHistory(prev => {
          // 如果已有历史版本，追加新版本
          if (prev.length > 0) {
            const newHistory = [...prev];
            // 如果当前不在最新版本，删除后面的版本
            if (currentHistoryIndex < newHistory.length - 1) {
              newHistory.splice(currentHistoryIndex + 1);
            }
            newHistory.push(result.content);
            setCurrentHistoryIndex(newHistory.length - 1);
            return newHistory;
          } else {
            // 首次生成：初始化历史版本
            setCurrentHistoryIndex(0);
            return [result.content];
          }
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setStatus('stopped');
      } else {
        setStatus('error');
        setError(err instanceof Error ? err.message : '生成失败');
      }
    } finally {
      setAbortController(null);
    }
  };

  // 处理润色
  const handlePolish = async (text: string) => {
    await handleGenerateContent(text, polishText);
  };

  // 处理续写
  const handleContinue = async (text: string) => {
    await handleGenerateContent(text, continueText);
  };

  // 处理扩写
  const handleExpand = async (text: string) => {
    await handleGenerateContent(text, expandText);
  };

  // 处理缩写
  const handleSummarize = async (text: string) => {
    await handleGenerateContent(text, summarizeText);
  };

  // 当抽屉打开且是润色/续写/扩写/缩写模式时，自动开始生成
  useEffect(() => {
    if (isOpen && (initialMode === 'polish' || initialMode === 'continue' || initialMode === 'expand' || initialMode === 'summarize') && status === 'idle') {
      const timer = setTimeout(() => {
        if (initialMode === 'polish') {
          handlePolish(selectedText || '');
        } else if (initialMode === 'continue') {
          handleContinue(selectedText || '');
        } else if (initialMode === 'expand') {
          handleExpand(selectedText || '');
        } else if (initialMode === 'summarize') {
          handleSummarize(selectedText || '');
        }
      }, 200);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMode]);

  // 停止生成
  const handleStop = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
  };

  // 处理插入/覆盖
  const handleInsert = (mode: 'replace' | 'insert') => {
    if (generatedContent && generatedContent.trim()) {
      onInsert(generatedContent, mode);
      onClose();
    } else {
      alert('没有可插入的内容');
    }
  };

  // 替换
  const handleReplaceAll = () => {
    handleInsert('replace');
  };

  // 插入右侧
  const handleInsertRight = () => {
    handleInsert('insert');
  };

  // 返回修改配置
  const handleBackToEdit = () => {
    setStatus('idle');
    setGeneratedContent('');
    setError('');
    setIsLiked(false);
    setIsDisliked(false);
    setConversationInput('');
    setConversationHistory([]);
    setContentHistory([]);
    setCurrentHistoryIndex(-1);
    setShowHistoryDropdown(false);
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    // 注意：不重置 referenceFile，保留用户已选择的文件
  };

  // 查看历史版本
  const handleViewHistory = (index: number) => {
    setCurrentHistoryIndex(index);
    setGeneratedContent(contentHistory[index]);
    setShowHistoryDropdown(false);
  };

  // 切换历史版本下拉菜单
  const toggleHistoryDropdown = () => {
    setShowHistoryDropdown(!showHistoryDropdown);
  };

  // 点击外部关闭历史版本下拉菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showHistoryDropdown && !target.closest('.history-dropdown-container')) {
        setShowHistoryDropdown(false);
      }
    };

    if (showHistoryDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showHistoryDropdown]);

  // 处理复制
  const handleCopy = () => {
    if (generatedContent) {
      navigator.clipboard.writeText(generatedContent);
    }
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

  // 重置状态
  const handleClose = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setStatus('idle');
    setGeneratedContent('');
    setError('');
    onClose();
  };

  return (
    <>
      {isOpen && <div className="drawer-overlay" onClick={handleClose} />}
      <div className={`smart-edit-drawer ${isOpen ? 'open' : ''}`}>
        <div className="drawer-header">
          <h2>
            {activeMode === 'draft' && '拟稿'}
            {activeMode === 'polish' && '润色'}
            {activeMode === 'continue' && '续写'}
            {activeMode === 'expand' && '扩写'}
            {activeMode === 'summarize' && '缩写'}
          </h2>
          <button className="drawer-close" onClick={handleClose}>×</button>
        </div>

        <div className="drawer-content">
          {activeMode === 'draft' ? (
            // 拟稿配置表单或预览
            <div className="draft-config-panel">
              {status === 'idle' ? (
              <div className="config-form">
                {/* 发文类型分组 */}
                <div className="config-section-group">
                  <div className="section-header" onClick={() => toggleSection('documentType')}>
                    <h4 className="section-title">发文类型</h4>
                    <svg 
                      className={`section-toggle ${collapsedSections.has('documentType') ? 'collapsed' : ''}`}
                      width="16" 
                      height="16" 
                      viewBox="0 0 16 16" 
                      fill="none" 
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  {!collapsedSections.has('documentType') && (
                    <div className="section-content">
                      <div className="config-row">
                        <div className="config-field">
                          <label>一级类型</label>
                          <select
                            value={config.documentType}
                            onChange={(e) => handleConfigChange('documentType', e.target.value)}
                          >
                            <option value="红头文件">红头文件</option>
                            <option value="内部文件">内部文件</option>
                          </select>
                        </div>
                        <div className="config-field">
                          <label>二级类型</label>
                          <select
                            value={config.secondaryType}
                            onChange={(e) => handleConfigChange('secondaryType', e.target.value)}
                            disabled
                          >
                            <option value="公司发文">公司发文</option>
                          </select>
                        </div>
                        <div className="config-field">
                          <label>文种</label>
                          <select
                            value={config.documentKind}
                            onChange={(e) => handleConfigChange('documentKind', e.target.value)}
                          >
                            <option value="通知">通知</option>
                            <option value="请示">请示</option>
                            <option value="报告">报告</option>
                            <option value="函">函</option>
                            <option value="意见">意见</option>
                            <option value="决定">决定</option>
                            <option value="公告">公告</option>
                            <option value="会议纪要">会议纪要</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 基础信息分组 */}
                <div className="config-section-group">
                  <div className="section-header" onClick={() => toggleSection('basicInfo')}>
                    <h4 className="section-title">基础信息</h4>
                    <svg 
                      className={`section-toggle ${collapsedSections.has('basicInfo') ? 'collapsed' : ''}`}
                      width="16" 
                      height="16" 
                      viewBox="0 0 16 16" 
                      fill="none" 
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  {!collapsedSections.has('basicInfo') && (
                    <div className="section-content">
                      <div className="config-row">
                        <div className="config-field">
                          <label>标题</label>
                          <input
                            type="text"
                            value={config.title}
                            onChange={(e) => handleConfigChange('title', e.target.value)}
                            placeholder="请填写标题"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 拟稿信息分组 */}
                <div className="config-section-group">
                  <div className="section-header" onClick={() => toggleSection('draftInfo')}>
                    <h4 className="section-title">拟稿信息</h4>
                    <svg 
                      className={`section-toggle ${collapsedSections.has('draftInfo') ? 'collapsed' : ''}`}
                      width="16" 
                      height="16" 
                      viewBox="0 0 16 16" 
                      fill="none" 
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  {!collapsedSections.has('draftInfo') && (
                    <div className="section-content">
                      <div className="config-row">
                        <div className="config-field config-field-full">
                          <label>主要内容</label>
                          <textarea
                            value={config.additionalRequirements}
                            onChange={(e) => handleConfigChange('additionalRequirements', e.target.value)}
                            placeholder="请输入您希望生成的公文主题与要点,如会议议定事项、通知内容、请示事由及请求等。"
                            rows={6}
                          />
                        </div>
                      </div>
                      <div className="config-row">
                        <div className="config-field">
                          <label>字数要求</label>
                          <div className="radio-group">
                            <label>
                              <input
                                type="radio"
                                name="length"
                                value="不限"
                                checked={config.length === '不限'}
                                onChange={(e) => handleConfigChange('length', e.target.value)}
                              />
                              <span>不限</span>
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="length"
                                value="500字"
                                checked={config.length === '500字'}
                                onChange={(e) => handleConfigChange('length', e.target.value)}
                              />
                              <span>500字</span>
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="length"
                                value="1000字"
                                checked={config.length === '1000字'}
                                onChange={(e) => handleConfigChange('length', e.target.value)}
                              />
                              <span>1000字</span>
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="length"
                                value="1500字"
                                checked={config.length === '1500字'}
                                onChange={(e) => handleConfigChange('length', e.target.value)}
                              />
                              <span>1500字</span>
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="length"
                                value="2000字"
                                checked={config.length === '2000字'}
                                onChange={(e) => handleConfigChange('length', e.target.value)}
                              />
                              <span>2000字</span>
                            </label>
                          </div>
                        </div>
                      </div>
                      <div className="config-row">
                        <div className="config-field config-field-full">
                          <label>参考信息</label>
                          <div className="upload-container">
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".doc,.docx,.pdf,.txt"
                              onChange={handleFileChange}
                              style={{ display: 'none' }}
                            />
                            {!referenceFile ? (
                              <div className="upload-field-wrapper">
                                <input
                                  type="text"
                                  className="upload-input"
                                  placeholder="点击上传参考文件"
                                  readOnly
                                  onClick={handleFileSelect}
                                />
                                <button className="upload-button" onClick={handleFileSelect}>
                                  选择文件
                                </button>
                              </div>
                            ) : (
                              <div className="uploaded-files-list">
                                <div className="uploaded-file-item">
                                  <span className="file-name" title={referenceFile.name}>
                                    {referenceFile.name}
                                  </span>
                                  <span className="file-size">{formatFileSize(referenceFile.size)}</span>
                                  <button
                                    className="file-remove-button"
                                    onClick={handleRemoveFile}
                                    title="删除"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                      <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="config-row">
                        <div className="config-field">
                          <label>翻译内容</label>
                          <div className="radio-group">
                            <label>
                              <input
                                type="radio"
                                name="translate"
                                value="否"
                                defaultChecked
                              />
                              <span>否</span>
                            </label>
                            <label>
                              <input
                                type="radio"
                                name="translate"
                                value="是"
                              />
                              <span>是</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              ) : (
                // 生成状态显示（替换配置表单）
                <div className="generation-preview">
                  <div className="preview-header">
                    <h3 className="preview-title">生成预览</h3>
                    {status === 'completed' && contentHistory.length > 0 && (
                      <div className="history-dropdown-container">
                        <button
                          className="history-button"
                          onClick={toggleHistoryDropdown}
                          title="查看历史版本"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3 2H13C13.5523 2 14 2.44772 14 3V13C14 13.5523 13.5523 14 13 14H3C2.44772 14 2 13.5523 2 13V3C2 2.44772 2.44772 2 3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M6 6L10 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M6 10L10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M5 6L5 6.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M5 10L5 10.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          <span className="history-count">{contentHistory.length}</span>
                        </button>
                        {showHistoryDropdown && (
                          <div className="history-dropdown">
                            {contentHistory.map((_, index) => (
                              <button
                                key={index}
                                className={`history-item ${currentHistoryIndex === index ? 'active' : ''}`}
                                onClick={() => handleViewHistory(index)}
                              >
                                <span className="history-item-label">版本 {index + 1}</span>
                                {currentHistoryIndex === index && (
                                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M13 4L6 11L3 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  </svg>
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {status === 'generating' && (
                    <div className="preview-generating-header">
                      <div className="generating-status">
                        <span className="generating-status-dot"></span>
                        <span>正在生成中...</span>
                      </div>
                      <button className="stop-button" onClick={handleStop}>
                        停止生成
                      </button>
                    </div>
                  )}
                  <div className="preview-content">
                    {generatedContent || (status === 'generating' ? '正在生成中...' : '')}
                    {status === 'generating' && <span className="cursor-blink">▊</span>}
                  </div>
                  {status === 'completed' && (
                    <>
                      <div className="preview-actions">
                        <button className="action-button icon-only-button" onClick={handleCopy} title="复制">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                            <path d="m20 20h-20v-17a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3zm-18-2h16v-15a1 1 0 0 0 -1-1h-14a1 1 0 0 0 -1 1zm20-13.816v17.816h-18v2h20v-17a3 3 0 0 0 -2-2.816z"/>
                          </svg>
                        </button>
                        <button className="action-button regenerate-action-button icon-only-button" onClick={() => handleGenerate()} title="重新生成">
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
                    <div className="conversation-input-wrapper">
                      <div className="conversation-input-container">
                        <input
                          type="text"
                          className="conversation-input"
                          placeholder="输入修改意见或要求，点击再次生成..."
                          value={conversationInput}
                          onChange={(e) => setConversationInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleRegenerate();
                            }
                          }}
                        />
                        <button
                          className="conversation-regenerate-button"
                          onClick={handleRegenerate}
                          disabled={!conversationInput.trim()}
                          title="再次生成"
                        >
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        </button>
                      </div>
                    </div>
                  </>
                  )}
                  {status === 'error' && (
                    <div className="error-message">
                      生成失败：{error}
                    </div>
                  )}
                </div>
              )}
            </div>
                ) : activeMode === 'polish' ? (
                  // 润色模式：直接显示预览，无配置表单
                  <div className="generation-preview">
                    <div className="preview-header">
                      <h3 className="preview-title">生成预览</h3>
                      {status === 'completed' && contentHistory.length > 0 && (
                        <div className="history-dropdown-container">
                          <button
                            className="history-button"
                            onClick={toggleHistoryDropdown}
                            title="查看历史版本"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M3 2H13C13.5523 2 14 2.44772 14 3V13C14 13.5523 13.5523 14 13 14H3C2.44772 14 2 13.5523 2 13V3C2 2.44772 2.44772 2 3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M6 6L10 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M6 10L10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M5 6L5 6.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M5 10L5 10.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <span className="history-count">{contentHistory.length}</span>
                          </button>
                          {showHistoryDropdown && (
                            <div className="history-dropdown">
                              {contentHistory.map((_, index) => (
                                <button
                                  key={index}
                                  className={`history-item ${currentHistoryIndex === index ? 'active' : ''}`}
                                  onClick={() => handleViewHistory(index)}
                                >
                                  <span className="history-item-label">版本 {index + 1}</span>
                                  {currentHistoryIndex === index && (
                                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                      <path d="M13 4L6 11L3 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {status === 'generating' && (
                      <div className="preview-generating-header">
                        <div className="generating-status">
                          <span className="generating-status-dot"></span>
                          <span>正在生成中...</span>
                        </div>
                        <button className="stop-button" onClick={handleStop}>
                          停止生成
                        </button>
                      </div>
                    )}
                    <div className="preview-content">
                      {status === 'generating' && !generatedContent ? '正在生成中...' : generatedContent}
                      {status === 'generating' && <span className="cursor-blink">▊</span>}
                      {status === 'idle' && !generatedContent && (
                        <div style={{ color: '#999', textAlign: 'center', padding: '40px 20px' }}>
                          正在准备润色...
                        </div>
                      )}
                    </div>
                    {status === 'completed' && (
                      <>
                        <div className="preview-actions">
                          <button className="action-button icon-only-button" onClick={handleCopy} title="复制">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                              <path d="m20 20h-20v-17a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3zm-18-2h16v-15a1 1 0 0 0 -1-1h-14a1 1 0 0 0 -1 1zm20-13.816v17.816h-18v2h20v-17a3 3 0 0 0 -2-2.816z"/>
                            </svg>
                          </button>
                          <button className="action-button regenerate-action-button icon-only-button" onClick={() => handlePolish(selectedText || '')} title="重新生成">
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
                        <div className="conversation-input-wrapper">
                          <div className="conversation-input-container">
                            <input
                              type="text"
                              className="conversation-input"
                              placeholder="输入修改意见或要求，点击再次生成..."
                              value={conversationInput}
                              onChange={(e) => setConversationInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleRegenerate();
                                }
                              }}
                            />
                            <button
                              className="conversation-regenerate-button"
                              onClick={handleRegenerate}
                              disabled={!conversationInput.trim()}
                              title="再次生成"
                            >
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                    {status === 'error' && (
                      <div className="error-message">
                        润色失败：{error}
                      </div>
                    )}
                  </div>
                ) : activeMode === 'continue' || activeMode === 'expand' || activeMode === 'summarize' ? (
                  // 续写/扩写/缩写模式：直接显示预览，无配置表单
                  <div className="generation-preview">
                    <div className="preview-header">
                      <h3 className="preview-title">生成预览</h3>
                      {status === 'completed' && contentHistory.length > 0 && (
                        <div className="history-dropdown-container">
                          <button
                            className="history-button"
                            onClick={toggleHistoryDropdown}
                            title="查看历史版本"
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M3 2H13C13.5523 2 14 2.44772 14 3V13C14 13.5523 13.5523 14 13 14H3C2.44772 14 2 13.5523 2 13V3C2 2.44772 2.44772 2 3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M6 6L10 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M6 10L10 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M5 6L5 6.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              <path d="M5 10L5 10.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                            <span className="history-count">{contentHistory.length}</span>
                          </button>
                          {showHistoryDropdown && (
                            <div className="history-dropdown">
                              {contentHistory.map((_, index) => (
                                <button
                                  key={index}
                                  className={`history-item ${currentHistoryIndex === index ? 'active' : ''}`}
                                  onClick={() => handleViewHistory(index)}
                                >
                                  <span className="history-item-label">版本 {index + 1}</span>
                                  {currentHistoryIndex === index && (
                                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                      <path d="M13 4L6 11L3 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    {status === 'generating' && (
                      <div className="preview-generating-header">
                        <div className="generating-status">
                          <span className="generating-status-dot"></span>
                          <span>正在生成中...</span>
                        </div>
                        <button className="stop-button" onClick={handleStop}>
                          停止生成
                        </button>
                      </div>
                    )}
                    <div className="preview-content">
                      {status === 'generating' && !generatedContent ? '正在生成中...' : generatedContent}
                      {status === 'generating' && <span className="cursor-blink">▊</span>}
                      {status === 'idle' && !generatedContent && (
                        <div style={{ color: '#999', textAlign: 'center', padding: '40px 20px' }}>
                          正在准备生成...
                        </div>
                      )}
                    </div>
                    {status === 'completed' && (
                      <>
                        <div className="preview-actions">
                          <button className="action-button icon-only-button" onClick={handleCopy} title="复制">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                              <path d="m20 20h-20v-17a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3zm-18-2h16v-15a1 1 0 0 0 -1-1h-14a1 1 0 0 0 -1 1zm20-13.816v17.816h-18v2h20v-17a3 3 0 0 0 -2-2.816z"/>
                            </svg>
                          </button>
                          <button 
                            className="action-button regenerate-action-button icon-only-button" 
                            onClick={() => {
                              if (activeMode === 'continue') {
                                handleContinue(selectedText || '');
                              } else if (activeMode === 'expand') {
                                handleExpand(selectedText || '');
                              } else if (activeMode === 'summarize') {
                                handleSummarize(selectedText || '');
                              }
                            }}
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
                        <div className="conversation-input-wrapper">
                          <div className="conversation-input-container">
                            <input
                              type="text"
                              className="conversation-input"
                              placeholder="输入修改意见或要求，点击再次生成..."
                              value={conversationInput}
                              onChange={(e) => setConversationInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                  e.preventDefault();
                                  handleRegenerate();
                                }
                              }}
                            />
                            <button
                              className="conversation-regenerate-button"
                              onClick={handleRegenerate}
                              disabled={!conversationInput.trim()}
                              title="再次生成"
                            >
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M6 3L11 8L6 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                    {status === 'error' && (
                      <div className="error-message">
                        {activeMode === 'continue' && '续写失败：'}
                        {activeMode === 'expand' && '扩写失败：'}
                        {activeMode === 'summarize' && '缩写失败：'}
                        {error}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="other-mode-panel">
                    <div className="coming-soon">
                      <p>功能开发中...</p>
                    </div>
                  </div>
                )}
        </div>

        {(activeMode === 'draft' || activeMode === 'polish' || activeMode === 'continue' || activeMode === 'expand' || activeMode === 'summarize') && (
          <div className="drawer-footer">
            {activeMode === 'draft' && status === 'idle' && (
              <>
                <div className="drawer-footer-left"></div>
                <div className="drawer-footer-right">
                  <button className="footer-button cancel-button" onClick={handleClose}>
                    取消生成
                  </button>
                  <button className="footer-button generate-button" onClick={() => handleGenerate()}>
                    开始生成
                  </button>
                </div>
              </>
            )}
            {(status === 'generating' || status === 'stopped' || status === 'completed' || status === 'error') && (
              <>
                <div className="drawer-footer-left"></div>
                <div className="drawer-footer-right">
                  {activeMode === 'draft' && status !== 'generating' && (
                    <button className="footer-button back-button" onClick={handleBackToEdit}>
                      返回修改
                    </button>
                  )}
                  {(status === 'completed' || status === 'stopped') && generatedContent && (
                    <>
                      {/* 续写模式不显示替换按钮 */}
                      {activeMode !== 'continue' && (
                        <button className="footer-button replace-button" onClick={handleReplaceAll}>
                          {activeMode === 'draft' ? '全文替换' : '替换'}
                        </button>
                      )}
                      <button className="footer-button insert-button" onClick={handleInsertRight}>
                        插入右侧
                      </button>
                    </>
                  )}
                  {status === 'error' && (
                    <button 
                      className="footer-button regenerate-button" 
                      onClick={() => {
                        if (activeMode === 'polish') {
                          handlePolish(selectedText || '');
                        } else if (activeMode === 'continue') {
                          handleContinue(selectedText || '');
                        } else if (activeMode === 'expand') {
                          handleExpand(selectedText || '');
                        } else if (activeMode === 'summarize') {
                          handleSummarize(selectedText || '');
                        } else {
                          handleGenerate();
                        }
                      }}
                    >
                      重试
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
};

