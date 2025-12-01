import React, { useRef, useState } from 'react';
import { smartFormatAdjust, analyzeFormat } from '../services/formatService';
import { FormatAnalysisResult, ProofreadError } from '../types';
import { detectProofreadErrors } from '../services/proofreadService';
import { ProofreadDialog } from './ProofreadDialog';
import './EditorPanel.css';

interface EditorPanelProps {
  content: string;
  onContentChange: (content: string) => void;
  onPaste: (text: string) => void;
  isProcessing?: boolean;
  isAnalyzingFormat?: boolean;
  formatAnalysis?: FormatAnalysisResult | null;
  onFormatAdjust?: (options: any) => Promise<void>;
  onDismissFormatAnalysis?: () => void;
  isLeftPanelCollapsed?: boolean;
  onLeftPanelCollapseChange?: (collapsed: boolean) => void;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  content,
  onContentChange,
  onPaste,
  isProcessing,
  isAnalyzingFormat = false,
  formatAnalysis = null,
  onFormatAdjust,
  onDismissFormatAnalysis,
  isLeftPanelCollapsed = false,
  onLeftPanelCollapseChange
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState('开始');
  const [zoom, setZoom] = useState(86);
  const [wordCount, setWordCount] = useState(0);
  const [lineCount, setLineCount] = useState(1);
  const [isFormatting, setIsFormatting] = useState(false);
  const [formatToast, setFormatToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [showProofreadDialog, setShowProofreadDialog] = useState(false);
  const [proofreadErrors, setProofreadErrors] = useState<ProofreadError[]>([]);

  const showFormatToast = (message: string, type: 'success' | 'error') => {
    setFormatToast({ message, type });
    setTimeout(() => setFormatToast(null), 3000);
  };

  // 从 HTML 内容中提取纯文本用于统计
  React.useEffect(() => {
    if (editorRef.current) {
      const text = editorRef.current.innerText || '';
      const lines = text.split('\n').length;
      const words = text.replace(/\s+/g, '').length;
      setLineCount(lines);
      setWordCount(words);
    }
  }, [content]);

  // 同步外部 content 到编辑器
  React.useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content;
    }
  }, [content]);

  const handleSmartFormat = async () => {
    if (!editorRef.current || !editorRef.current.innerText.trim()) {
      alert('请先输入或粘贴内容');
      return;
    }

    setIsFormatting(true);
    try {
      const plainText = editorRef.current.innerText;
      const result = await smartFormatAdjust(plainText, {
        autoFormatHeadings: true,
        autoFormatLists: true,
        firstLineIndent: 2, // 首行缩进2个字符
      });

      if (result.success && result.formattedContent) {
        // 将格式化后的文本转换为 HTML
        const htmlContent = formatTextToHTML(result.formattedContent);
        if (editorRef.current) {
          editorRef.current.innerHTML = htmlContent;
          onContentChange(htmlContent);
        }
        // 显示成功提示（使用Toast）
        showFormatToast(result.message, 'success');
      } else {
        showFormatToast(result.message || '格式调整失败', 'error');
      }
    } catch (error) {
      console.error('格式调整失败:', error);
      showFormatToast('格式调整失败，请稍后重试', 'error');
    } finally {
      setIsFormatting(false);
    }
  };

  // 将纯文本转换为 HTML，应用格式
  const formatTextToHTML = (text: string): string => {
    const lines = text.split('\n');
    const htmlLines: string[] = [];
    let isFirstParagraph = true;
    let prevWasHeading = false;
    
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      
      if (!trimmed) {
        htmlLines.push('<br>');
        prevWasHeading = false;
        return;
      }
      
      // 移除全角空格（可能是之前格式化的居中标记）
      const cleanTrimmed = trimmed.replace(/^　+/, '');
      
      // 检测一级标题（居中、加粗、较大字号）
      // 匹配：一、二、三、... 或 第一章、第二章、... 或包含"标题"关键词的短行
      const isLevel1Heading = /^[一二三四五六七八九十]+[、.]/.test(cleanTrimmed) || 
                             /^第[一二三四五六七八九十]+[章节部分]/.test(cleanTrimmed) ||
                             (/^.{2,30}$/.test(cleanTrimmed) && /标题|通知|公告|决定|意见|办法|规定|关于/.test(cleanTrimmed));
      
      // 检测二级标题（加粗）
      const isLevel2Heading = /^[（(][一二三四五六七八九十]+[）)]/.test(cleanTrimmed) ||
                             (/^\d+[.、]\s/.test(cleanTrimmed) && cleanTrimmed.length < 50 && !prevWasHeading);
      
      if (isLevel1Heading) {
        // 一级标题：居中、加粗、大字号、深色、边框
        if (!prevWasHeading && htmlLines.length > 0 && htmlLines[htmlLines.length - 1] !== '<br>') {
          htmlLines.push('<br>');
        }
        htmlLines.push(`<h1 style="text-align: center; font-weight: bold; font-size: 24px; margin: 24px 0; color: #004A86; letter-spacing: 2px; border-bottom: 2px solid #0069AC; padding-bottom: 8px;">${cleanTrimmed}</h1>`);
        htmlLines.push('<br>');
        prevWasHeading = true;
        isFirstParagraph = true;
        return;
      }
      
      if (isLevel2Heading) {
        // 二级标题：加粗、较大字号、深色
        if (!prevWasHeading && htmlLines.length > 0 && htmlLines[htmlLines.length - 1] !== '<br>') {
          htmlLines.push('<br>');
        }
        htmlLines.push(`<h2 style="font-weight: bold; font-size: 19px; margin: 18px 0; color: #0069AC; letter-spacing: 1px;">${cleanTrimmed}</h2>`);
        htmlLines.push('<br>');
        prevWasHeading = true;
        isFirstParagraph = true;
        return;
      }
      
      // 检测列表项
      if (/^\d+\.\s/.test(cleanTrimmed)) {
        htmlLines.push(`<p style="margin: 8px 0; padding-left: 24px; line-height: 1.8;">${cleanTrimmed}</p>`);
        prevWasHeading = false;
        isFirstParagraph = false;
        return;
      }
      
      // 普通段落
      // 如果前一行是空行或者是段落开始，添加首行缩进
      const prevLine = index > 0 ? lines[index - 1].trim() : '';
      const shouldIndent = isFirstParagraph || prevLine === '' || prevWasHeading;
      
      if (shouldIndent) {
        htmlLines.push(`<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">${cleanTrimmed}</p>`);
        isFirstParagraph = false;
      } else {
        htmlLines.push(`<p style="margin: 10px 0; line-height: 2; font-size: 14px; color: #333;">${cleanTrimmed}</p>`);
      }
      
      prevWasHeading = false;
    });
    
    return htmlLines.join('');
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    
    const clipboardData = e.clipboardData;
    const pastedText = clipboardData.getData('text/plain');
    
    if (pastedText.trim()) {
      // 触发粘贴事件回调（传递纯文本）
      onPaste(pastedText);
      
      // 插入纯文本到编辑器
      if (editorRef.current) {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const textNode = document.createTextNode(pastedText);
          range.insertNode(textNode);
          range.setStartAfter(textNode);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        
        // 更新内容
        onContentChange(editorRef.current.innerHTML);
      }
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      onContentChange(editorRef.current.innerHTML);
    }
  };

  const tabs = ['开始', '插入', '页面', '审阅', '视图', '效率'];

  return (
    <div className="editor-panel">
      {formatToast && (
        <div className={`format-toast format-toast-${formatToast.type}`}>
          {formatToast.type === 'success' ? (
            <>
              <div className="circular-icon success">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16.667 5L7.5 14.167 3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span>{formatToast.message}</span>
            </>
          ) : (
            <>
              <div className="circular-icon error">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span>{formatToast.message}</span>
            </>
          )}
        </div>
      )}
      {(isAnalyzingFormat || formatAnalysis) && (
        <div className="format-analysis-toast">
          <div className="toast-content toast-format-analysis">
            {isAnalyzingFormat ? (
              <div className="analysis-loading">
                <div className="circular-icon loading">
                  <span className="toast-spinner"></span>
                </div>
                <span>正在分析格式...</span>
              </div>
            ) : formatAnalysis && formatAnalysis.suggestions.length > 0 ? (
              <>
                <div className="circular-icon info">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M10 18C14.4183 18 18 14.4183 18 10C18 5.58172 14.4183 2 10 2C5.58172 2 2 5.58172 2 10C2 14.4183 5.58172 18 10 18Z" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10 6V10M10 14H10.01" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
                <div className="suggestion-content">
                  <span className="suggestion-text">
                    检测到可优化的格式，是否进行智能格式调整？
                  </span>
                  <div className="suggestion-actions">
                    <button 
                      className="suggestion-button-icon primary"
                      onClick={async () => {
                        if (onFormatAdjust) {
                          setIsFormatting(true);
                          try {
                            await onFormatAdjust({
                              autoFormatHeadings: formatAnalysis.hasHeadings,
                              autoFormatLists: formatAnalysis.hasLists,
                              firstLineIndent: formatAnalysis.needsIndent ? 2 : undefined,
                            });
                            showFormatToast('格式调整成功', 'success');
                          } catch (error) {
                            showFormatToast('格式调整失败，请稍后重试', 'error');
                          } finally {
                            setIsFormatting(false);
                            onDismissFormatAnalysis && onDismissFormatAnalysis();
                          }
                        }
                      }}
                      disabled={isFormatting}
                      title="调整"
                    >
                      {isFormatting ? (
                        <div className="button-spinner"></div>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M13.3333 4L6 11.3333L2.66667 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      )}
                    </button>
                    <button 
                      className="suggestion-button-icon"
                      onClick={() => onDismissFormatAnalysis && onDismissFormatAnalysis()}
                      title="忽略"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
      <div className="panel-resize-buttons">
        <button
          className="panel-resize-button"
          onClick={() => onLeftPanelCollapseChange && onLeftPanelCollapseChange(true)}
          title="收缩左侧面板"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 4L10 8L6 12"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          className="panel-resize-button"
          onClick={() => onLeftPanelCollapseChange && onLeftPanelCollapseChange(false)}
          title="展开左侧面板"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 16 16"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M10 4L6 8L10 12"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <div className="editor-header">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button className="toolbar-button">高级编辑</button>
          <button 
            className="toolbar-button" 
            onClick={async () => {
              if (!content.trim()) {
                alert('请先输入或粘贴内容');
                return;
              }
              setShowProofreadDialog(true);
              try {
                const errors = await detectProofreadErrors(content);
                setProofreadErrors(errors);
              } catch (error) {
                console.error('智能核稿失败:', error);
                alert('智能核稿失败，请稍后重试');
              }
            }}
          >
            智能核稿
          </button>
          <button 
            className="toolbar-button" 
            onClick={handleSmartFormat}
            disabled={isFormatting}
          >
            {isFormatting ? '调整中...' : '格式调整'}
          </button>
          <button className="toolbar-button">转PDF</button>
        </div>
      </div>
      
      <div className="editor-toolbar">
        <div className="toolbar-main">
          <div className="toolbar-left">
            <button className="menu-button" title="菜单">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M2 4H14M2 8H14M2 12H14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
            <span className="toolbar-title">正文</span>
          </div>
          <div className="toolbar-tabs">
            {tabs.map(tab => (
              <button
                key={tab}
                className={`toolbar-tab ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="connection-status">
            <svg className="user-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="8" cy="6" r="3" fill="#1976d2"/>
              <path d="M3 14C3 11 5.5 9 8 9C10.5 9 13 11 13 14" stroke="#ff4444" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <svg className="wifi-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M2 6C4 4 6.5 3 8 3C9.5 3 12 4 14 6M5 9C6 8 6.5 8 8 8C9.5 8 10 8 11 9M8 12L8 13" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>重连中</span>
          </div>
        </div>
        
        {activeTab === '开始' && (
          <div className="toolbar-secondary">
            <button className="toolbar-icon" title="撤销">↶</button>
            <button className="toolbar-icon" title="重做">↷</button>
            <span className="toolbar-separator"></span>
            <select className="toolbar-dropdown" defaultValue="仿宋_GB2312">
              <option>仿宋_GB2312</option>
              <option>宋体</option>
              <option>黑体</option>
              <option>楷体</option>
            </select>
            <select className="toolbar-dropdown" defaultValue="三号">
              <option>初号</option>
              <option>小初</option>
              <option>一号</option>
              <option>小一</option>
              <option>二号</option>
              <option>小二</option>
              <option>三号</option>
              <option>小三</option>
            </select>
            <span className="toolbar-separator"></span>
            <button className="toolbar-icon" title="加粗"><strong>B</strong></button>
            <button className="toolbar-icon" title="斜体"><em>I</em></button>
            <button className="toolbar-icon" title="下划线"><u>U</u></button>
            <button className="toolbar-icon" title="删除线">A̶</button>
            <span className="toolbar-separator"></span>
            <button className="toolbar-icon" title="字体颜色">A</button>
            <button className="toolbar-icon" title="背景色">🖍</button>
            <span className="toolbar-separator"></span>
            <button className="toolbar-icon" title="左对齐">☰</button>
            <button className="toolbar-icon" title="居中">☰</button>
            <button className="toolbar-icon" title="右对齐">☰</button>
            <button className="toolbar-icon" title="两端对齐">☰</button>
            <span className="toolbar-separator"></span>
            <button className="toolbar-icon" title="项目符号">•</button>
            <button className="toolbar-icon" title="编号">1.</button>
            <button className="toolbar-icon" title="减少缩进">←</button>
            <button className="toolbar-icon" title="增加缩进">→</button>
            <button className="toolbar-icon" title="行距">☰</button>
          </div>
        )}
      </div>

      <div className="editor-content">
        <div
          ref={editorRef}
          className="editor-textarea"
          contentEditable
          onInput={handleInput}
          onPaste={handlePaste}
          data-placeholder="在此输入或粘贴正文内容..."
          suppressContentEditableWarning
        />
        {isFormatting && (
          <div className="format-scan-overlay">
            <div className="format-scan-line"></div>
          </div>
        )}
      </div>

      <div className="editor-footer">
        <div className="footer-info">
          <span>页面:1/1</span>
          <span>节:1/1</span>
          <span>行:{lineCount}</span>
          <span>列:1</span>
          <span>字数:{wordCount}</span>
        </div>
        <div className="footer-controls">
          <div className="zoom-controls">
            <button className="zoom-button" onClick={() => setZoom(Math.max(50, zoom - 10))}>-</button>
            <span className="zoom-value">{zoom}%</span>
            <button className="zoom-button" onClick={() => setZoom(Math.min(200, zoom + 10))}>+</button>
          </div>
          <button className="fullscreen-button" title="全屏">⛶</button>
        </div>
      </div>

      {showProofreadDialog && (
        <ProofreadDialog
          content={content}
          errors={proofreadErrors}
          onClose={() => {
            setShowProofreadDialog(false);
            setProofreadErrors([]);
          }}
          onContentChange={async (newContent) => {
            onContentChange(newContent);
            // 重新检测错误（因为内容已更改）
            try {
              const errors = await detectProofreadErrors(newContent);
              setProofreadErrors(errors);
            } catch (error) {
              console.error('重新检测错误失败:', error);
            }
          }}
          onErrorRemove={(errorId) => {
            setProofreadErrors(prev => prev.filter(e => e.id !== errorId));
          }}
        />
      )}
    </div>
  );
};


