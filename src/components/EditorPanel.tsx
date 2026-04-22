import React, { useRef, useState } from 'react';
import { smartFormatAdjust } from '../services/formatService';
import { FormatAnalysisResult, ProofreadError } from '../types';
import { detectProofreadErrors } from '../services/proofreadService';
import { ProofreadDialog } from './ProofreadDialog';
import { SmartSummaryDrawer } from './SmartSummaryDrawer';
import { KnowledgeAssistant } from './KnowledgeAssistant';
import './EditorPanel.css';

interface EditorPanelProps {
  content: string;
  onContentChange: (content: string) => void;
  onPaste: (text: string) => void;
  isAnalyzingFormat?: boolean;
  formatAnalysis?: FormatAnalysisResult | null;
  onFormatAdjust?: (options: any) => Promise<void>;
  onDismissFormatAnalysis?: () => void;
  isLeftPanelCollapsed?: boolean;
  onLeftPanelCollapseChange?: (collapsed: boolean) => void;
  onOpenSmartEditDrawer?: (mode: 'draft' | 'polish' | 'continue' | 'expand' | 'summarize', selectedText?: string) => void;
  isReadOnly?: boolean;
  showOnlySummary?: boolean;
  hideToolbarSecondary?: boolean;
}

export const EditorPanel: React.FC<EditorPanelProps> = ({
  content,
  onContentChange,
  onPaste,
  isAnalyzingFormat = false,
  formatAnalysis = null,
  onFormatAdjust,
  onDismissFormatAnalysis,
  onLeftPanelCollapseChange,
  onOpenSmartEditDrawer,
  isReadOnly = false,
  showOnlySummary = false,
  hideToolbarSecondary = false
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState('开始');
  const [zoom, setZoom] = useState(86);
  const [wordCount, setWordCount] = useState(0);
  const [lineCount, setLineCount] = useState(1);
  const [isFormatting, setIsFormatting] = useState(false);
  const [formatToast, setFormatToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [formatFeedback, setFormatFeedback] = useState<'none' | 'like' | 'dislike'>('none');
  const [showProofreadDialog, setShowProofreadDialog] = useState(false);
  const [proofreadErrors, setProofreadErrors] = useState<ProofreadError[]>([]);
  const [removedProofreadErrorIds, setRemovedProofreadErrorIds] = useState<Set<string>>(new Set());
  const [showSmartEditDropdown, setShowSmartEditDropdown] = useState(false);
  const [showSummaryDrawer, setShowSummaryDrawer] = useState(false);
  const [showKnowledgeAssistant, setShowKnowledgeAssistant] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭下拉菜单
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowSmartEditDropdown(false);
      }
    };

    if (showSmartEditDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showSmartEditDropdown]);

  const showFormatToast = (message: string, type: 'success' | 'error') => {
    setFormatFeedback('none');
    setFormatToast({ message, type });
    setTimeout(() => setFormatToast(null), 30000); // 30 秒自动关闭，给用户更多反馈时间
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
      
      // 区分“公文主标题”和“章节标题”
      // - 主标题：短句，包含通知/公告/决定/意见/办法/规定/关于 等关键词，但不是“一、/第X章/（一）”这类章节编号
      // - 章节标题：一、二、三… 或 第X章… 或 （一）（二）…
      const isSectionHeading =
        /^[一二三四五六七八九十]+[、.]/.test(cleanTrimmed) ||
        /^第[一二三四五六七八九十]+[章节部分]/.test(cleanTrimmed) ||
        /^[（(][一二三四五六七八九十]+[）)]/.test(cleanTrimmed);

      const isDocTitle =
        !isSectionHeading &&
        /^.{2,40}$/.test(cleanTrimmed) &&
        /通知|公告|决定|意见|办法|规定|关于/.test(cleanTrimmed);
      
      // 检测二级标题（加粗）
      const isLevel2Heading = /^[（(][一二三四五六七八九十]+[）)]/.test(cleanTrimmed) ||
                             (/^\d+[.、]\s/.test(cleanTrimmed) && cleanTrimmed.length < 50 && !prevWasHeading);
      
      if (isDocTitle) {
        // 一级标题：居中、加粗、大字号（公文风格不加装饰横线）
        if (!prevWasHeading && htmlLines.length > 0 && htmlLines[htmlLines.length - 1] !== '<br>') {
          htmlLines.push('<br>');
        }
        htmlLines.push(`<h1 style="text-align: center; font-weight: bold; font-size: 22px; margin: 20px 0 14px 0; color: #171c25; letter-spacing: 0.5px;">${cleanTrimmed}</h1>`);
        htmlLines.push('<br>');
        prevWasHeading = true;
        isFirstParagraph = true;
        return;
      }

      if (isSectionHeading) {
        // 章节标题：不居中，按二级标题样式处理
        if (!prevWasHeading && htmlLines.length > 0 && htmlLines[htmlLines.length - 1] !== '<br>') {
          htmlLines.push('<br>');
        }
        htmlLines.push(`<h2 style="font-weight: bold; font-size: 16px; margin: 16px 0 10px 0; color: #171c25; letter-spacing: 0;">${cleanTrimmed}</h2>`);
        htmlLines.push('<br>');
        prevWasHeading = true;
        isFirstParagraph = true;
        return;
      }
      
      if (isLevel2Heading) {
        // 二级标题：加粗、常用字号、黑色
        if (!prevWasHeading && htmlLines.length > 0 && htmlLines[htmlLines.length - 1] !== '<br>') {
          htmlLines.push('<br>');
        }
        htmlLines.push(`<h2 style="font-weight: bold; font-size: 16px; margin: 16px 0 10px 0; color: #171c25; letter-spacing: 0;">${cleanTrimmed}</h2>`);
        htmlLines.push('<br>');
        prevWasHeading = true;
        isFirstParagraph = true;
        return;
      }
      
      // 检测列表项
      if (/^\d+\.\s/.test(cleanTrimmed)) {
        htmlLines.push(`<p style="margin: 4px 0; padding-left: 24px; line-height: 1.35;">${cleanTrimmed}</p>`);
        prevWasHeading = false;
        isFirstParagraph = false;
        return;
      }

      // 落款/日期（公文末尾）右对齐
      const isSignOffLine =
        /XX集团有限公司综合管理部/.test(cleanTrimmed) ||
        /^\d{4}年\d{1,2}月\d{1,2}日$/.test(cleanTrimmed);
      if (isSignOffLine) {
        htmlLines.push(`<p style="margin: 6px 0; text-align: right; line-height: 1.5; font-size: 14px; color: #333;">${cleanTrimmed}</p>`);
        prevWasHeading = false;
        isFirstParagraph = true;
        return;
      }
      
      // 普通段落
      // 如果前一行是空行或者是段落开始，添加首行缩进
      const prevLine = index > 0 ? lines[index - 1].trim() : '';
      const shouldIndent = isFirstParagraph || prevLine === '' || prevWasHeading;
      
      if (shouldIndent) {
        htmlLines.push(`<p style="margin: 6px 0; text-indent: 2em; line-height: 1.4; font-size: 14px; color: #333;">${cleanTrimmed}</p>`);
        isFirstParagraph = false;
      } else {
        htmlLines.push(`<p style="margin: 6px 0; line-height: 1.4; font-size: 14px; color: #333;">${cleanTrimmed}</p>`);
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
            <div className="format-toast-icon success">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16.667 5L7.5 14.167 3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          ) : (
            <div className="format-toast-icon error">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          )}
          <div className="msg-with-actions">
            <span className="msg-text">{formatToast.message}</span>
            <div className="msg-actions">
              <button
                className={`msg-icon-btn like${formatFeedback === 'like' ? ' active' : ''}`}
                type="button"
                title="这条提示对我有用"
                onClick={(e) => {
                  e.stopPropagation();
                  console.log('[FormatToast] like clicked', formatToast.type);
                  setFormatFeedback(prev => (prev === 'like' ? 'none' : 'like'));
                }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M15.021,7l.336-2.041a3.044,3.044,0,0,0-4.208-3.287A3.139,3.139,0,0,0,9.582,3.225L7.717,7H3a3,3,0,0,0-3,3v9a3,3,0,0,0,3,3H22.018L24,10.963,24.016,7ZM2,19V10A1,1,0,0,1,3,9H7V20H3A1,1,0,0,1,2,19Zm20-8.3L20.33,20H9V8.909l2.419-4.9A1.07,1.07,0,0,1,13.141,3.8a1.024,1.024,0,0,1,.233.84L12.655,9H22Z" />
                </svg>
              </button>
              <button
                className={`msg-icon-btn dislike${formatFeedback === 'dislike' ? ' active' : ''}`}
                type="button"
                title="这条提示对我没帮助"
                onClick={(e) => {
                  e.stopPropagation();
                  console.log('[FormatToast] dislike clicked', formatToast.type);
                  setFormatFeedback(prev => (prev === 'dislike' ? 'none' : 'dislike'));
                }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M24,14.214,22,3H3A3,3,0,0,0,0,6v9a3,3,0,0,0,3,3H7.712l1.914,3.879a3.038,3.038,0,0,0,5.721-1.838L15.011,18H24ZM2,15V6A1,1,0,0,1,3,5H7V16H3A1,1,0,0,1,2,15Zm20,1H12.655l.719,4.365a1.024,1.024,0,0,1-.233.84,1.071,1.071,0,0,1-1.722-.212L9,16.091V5H20.33L22,14.3Z" />
                </svg>
              </button>
              <button
                className="msg-icon-btn msg-close-btn"
                type="button"
                title="关闭"
                onClick={(e) => {
                  e.stopPropagation();
                  setFormatToast(null);
                }}
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                  <path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.29z" />
                </svg>
              </button>
            </div>
          </div>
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
          {!showOnlySummary && (
            <>
              <button className="toolbar-button">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '6px' }}>
                  <path d="M2 4H14M2 8H14M2 12H10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                高级编辑
              </button>
              <div 
                ref={dropdownRef}
                className="smart-edit-dropdown-container"
              >
                <button 
                  className="toolbar-button smart-edit-button" 
                  onClick={() => setShowSmartEditDropdown(!showSmartEditDropdown)}
                  onMouseEnter={() => setShowSmartEditDropdown(true)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M19.134,11.569c0-.376-.211-.721-.547-.892-.86-.438-1.781-.841-2.813-1.233-1.706-.654-2.949-1.916-3.595-3.645-.387-1.049-.785-1.983-1.216-2.855-.169-.34-.517-.556-.896-.556s-.729,.216-.896,.557c-.43,.869-.827,1.803-1.214,2.85-.646,1.732-1.89,2.994-3.593,3.647-1.038,.395-1.96,.798-2.817,1.235-.335,.17-.546,.515-.546,.891s.211,.721,.547,.892c.862,.438,1.783,.842,2.813,1.232,1.706,.654,2.949,1.916,3.595,3.646,.389,1.053,.786,1.985,1.215,2.854,.169,.341,.516,.557,.896,.557s.728-.216,.896-.557c.431-.869,.828-1.803,1.214-2.851,.647-1.732,1.892-2.994,3.593-3.647,1.034-.392,1.955-.795,2.817-1.233,.336-.171,.547-.515,.547-.892Zm-4.077,.257c-2.224,.853-3.911,2.563-4.755,4.82-.078,.212-.156,.418-.235,.62-.079-.202-.157-.409-.237-.624-.84-2.252-2.527-3.963-4.756-4.818-.224-.084-.44-.17-.652-.255,.211-.086,.43-.171,.656-.257,2.225-.854,3.912-2.564,4.753-4.819,.079-.213,.158-.42,.236-.621,.079,.203,.158,.411,.237,.624,.842,2.253,2.529,3.963,4.756,4.817,.224,.084,.441,.17,.653,.256-.213,.086-.432,.171-.656,.257Z"/>
                    <path d="M17.096,6.542c.255,.13,.506,.237,.753,.331,.207,.08,.352,.228,.43,.435,.092,.253,.197,.505,.324,.763,.167,.342,.515,.56,.896,.56h.002c.38,0,.728-.216,.896-.557,.127-.257,.231-.51,.324-.761,.08-.212,.225-.36,.428-.438,.251-.095,.501-.202,.756-.332,.336-.17,.547-.516,.547-.892s-.212-.721-.548-.891c-.254-.128-.504-.235-.752-.33-.206-.079-.351-.227-.43-.437-.094-.253-.198-.506-.326-.764-.168-.34-.516-.556-.896-.556h-.002c-.381,0-.728,.217-.896,.559-.126,.257-.231,.51-.322,.758-.08,.212-.225,.36-.428,.438-.252,.096-.502,.202-.757,.332-.336,.17-.547,.515-.547,.891s.211,.721,.547,.891Z"/>
                    <path d="M22.453,17.185c-.317-.161-.63-.295-.938-.411-.339-.13-.586-.382-.713-.724-.117-.316-.248-.632-.406-.952-.169-.341-.517-.557-.896-.557h0c-.381,0-.729,.217-.896,.559-.157,.32-.288,.635-.402,.945-.13,.347-.377,.599-.711,.727-.312,.118-.626,.252-.942,.414-.335,.171-.546,.515-.546,.891s.211,.72,.546,.891c.316,.161,.628,.294,.939,.413,.337,.129,.584,.38,.712,.723,.116,.315,.247,.631,.405,.95,.168,.341,.515,.557,.896,.558h0c.38,0,.727-.215,.896-.556,.159-.32,.29-.636,.406-.949,.128-.346,.375-.597,.712-.726,.312-.119,.623-.251,.939-.412,.336-.171,.547-.516,.547-.892s-.211-.721-.547-.892Z"/>
                  </svg>
                  <span>智能编辑</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                {showSmartEditDropdown && (
                  <div className="smart-edit-dropdown">
                    <div 
                      className="dropdown-item"
                      onClick={() => {
                        setShowSmartEditDropdown(false);
                        onOpenSmartEditDrawer && onOpenSmartEditDrawer('draft');
                      }}
                    >
                      <svg className="item-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9.288,13.067c-2.317.446-3.465,3.026-3.963,4.634A1,1,0,0,0,6.281,19H10a3,3,0,0,0,2.988-3.274A3.107,3.107,0,0,0,9.288,13.067Z"/>
                        <path d="M23,8.979a1,1,0,0,0-1,1V15H18a3,3,0,0,0-3,3v4H5a3,3,0,0,1-3-3V5A3,3,0,0,1,5,2H16.042a1,1,0,0,0,0-2H5A5.006,5.006,0,0,0,0,5V19a5.006,5.006,0,0,0,5,5H16.343a4.966,4.966,0,0,0,3.535-1.464l2.658-2.658A4.966,4.966,0,0,0,24,16.343V9.979A1,1,0,0,0,23,8.979ZM18.464,21.122a3.022,3.022,0,0,1-1.464.8V18a1,1,0,0,1,1-1h3.925a3.022,3.022,0,0,1-.8,1.464Z"/>
                        <path d="M14.566,14.17a1,1,0,0,1-.707-1.707L21.712,4.61a.943.943,0,0,0,0-1.335A.9.9,0,0,0,21.018,3a.933.933,0,0,0-.678.314l-7.6,8.407a1,1,0,0,1-1.484-1.341l7.6-8.4A2.949,2.949,0,0,1,20.963,1a2.985,2.985,0,0,1,2.163.862,2.947,2.947,0,0,1,0,4.163l-7.853,7.853A.993.993,0,0,1,14.566,14.17Z"/>
                      </svg>
                      <span>拟稿</span>
                    </div>
                    <div 
                      className="dropdown-item"
                      onClick={() => {
                        setShowSmartEditDropdown(false);
                        const selectedText = window.getSelection()?.toString() || '';
                        onOpenSmartEditDrawer && onOpenSmartEditDrawer('polish', selectedText);
                      }}
                    >
                      <svg className="item-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M14.081,5.586.9,18.769A3.064,3.064,0,0,0,5.23,23.1L18.414,9.919Zm1.505,4.333L13,12.505,11.5,11l2.586-2.586ZM3.816,21.688a1.087,1.087,0,0,1-1.5,0,1.062,1.062,0,0,1,0-1.5l7.769-7.77,1.505,1.505Zm17.517-7.06L24,15.962,21.333,17.3,20,19.962,18.667,17.3,16,15.962l2.667-1.334L20,11.962ZM6.667,5.333,4,4,6.667,2.667,8,0,9.333,2.667,12,4,9.333,5.333,8,8Zm12.666-.666L17,3.5l2.333-1.167L20.5,0l1.167,2.333L24,3.5,21.667,4.667,20.5,7Z"/>
                      </svg>
                      <span>润色</span>
                    </div>
                    <div 
                      className="dropdown-item"
                      onClick={() => {
                        setShowSmartEditDropdown(false);
                        const selectedText = window.getSelection()?.toString() || '';
                        onOpenSmartEditDrawer && onOpenSmartEditDrawer('continue', selectedText);
                      }}
                    >
                      <svg className="item-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="m22.75,9.693c.806.914,1.25,2.088,1.25,3.307v5c0,2.757-2.243,5-5,5H5c-2.757,0-5-2.243-5-5v-5c0-2.757,2.243-5,5-5h4c.553,0,1,.448,1,1s-.447,1-1,1h-4c-1.654,0-3,1.346-3,3v5c0,1.654,1.346,3,3,3h14c1.654,0,3-1.346,3-3v-5c0-.731-.267-1.436-.75-1.984-.365-.414-.326-1.046.089-1.412.413-.364,1.045-.326,1.411.088ZM5,15.5c0,.828.672,1.5,1.5,1.5s1.5-.672,1.5-1.5-.672-1.5-1.5-1.5-1.5.672-1.5,1.5Zm6.5,1.5c.828,0,1.5-.672,1.5-1.5s-.672-1.5-1.5-1.5-1.5.672-1.5,1.5.672,1.5,1.5,1.5Zm.5-6v-1.586c0-1.068.416-2.073,1.172-2.828L18.879.879c1.17-1.17,3.072-1.17,4.242,0,.566.566.879,1.32.879,2.121s-.313,1.555-.879,2.122l-5.707,5.707c-.755.755-1.76,1.172-2.828,1.172h-1.586c-.553,0-1-.448-1-1Zm2-1h.586c.534,0,1.036-.208,1.414-.586l5.707-5.707c.189-.189.293-.44.293-.707s-.104-.518-.293-.707c-.391-.391-1.023-.39-1.414,0l-5.707,5.707c-.372.373-.586.888-.586,1.414v.586Z"/>
                      </svg>
                      <span>续写</span>
                    </div>
                    <div 
                      className="dropdown-item"
                      onClick={() => {
                        setShowSmartEditDropdown(false);
                        const selectedText = window.getSelection()?.toString() || '';
                        onOpenSmartEditDrawer && onOpenSmartEditDrawer('expand', selectedText);
                      }}
                    >
                      <svg className="item-icon" width="16" height="16" viewBox="0 0 512 512" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M512,481.894L378.671,348.565c74.553-91.18,61.074-225.533-30.106-300.086S123.032-12.595,48.479,78.586   s-61.074,225.533,30.106,300.086c78.538,64.216,191.442,64.216,269.979,0L481.894,512L512,481.894z M213.916,384.25   c-94.073,0-170.334-76.261-170.334-170.334S119.843,43.582,213.916,43.582S384.25,119.843,384.25,213.916   C384.144,307.945,307.945,384.144,213.916,384.25z"/>
                        <polygon points="235.208,128.749 192.624,128.749 192.624,192.624 128.749,192.624 128.749,235.208 192.624,235.208    192.624,299.083 235.208,299.083 235.208,235.208 299.083,235.208 299.083,192.624 235.208,192.624  "/>
                      </svg>
                      <span>扩写</span>
                    </div>
                    <div 
                      className="dropdown-item"
                      onClick={() => {
                        setShowSmartEditDropdown(false);
                        const selectedText = window.getSelection()?.toString() || '';
                        onOpenSmartEditDrawer && onOpenSmartEditDrawer('summarize', selectedText);
                      }}
                    >
                      <svg className="item-icon" width="16" height="16" viewBox="0 0 512 512" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M511.89,481.79l-133.3-133.3c74.537-91.16,61.06-225.485-30.1-300.021s-225.485-61.06-300.021,30.1   s-61.06,225.485,30.1,300.021c78.521,64.202,191.401,64.202,269.921,0l133.3,133.3L511.89,481.79z M213.87,384.167   c-94.053,0-170.297-76.245-170.297-170.297S119.817,43.573,213.87,43.573s170.297,76.245,170.297,170.297   C384.062,307.879,307.879,384.062,213.87,384.167z"/>
                        <rect x="128.721" y="192.583" width="170.297" height="42.574"/>
                      </svg>
                      <span>缩写</span>
                    </div>
                  </div>
                )}
              </div>
              <button 
                className="toolbar-button" 
                onClick={async () => {
                  if (!content.trim()) {
                    alert('请先输入或粘贴内容');
                    return;
                  }
                  // 每次打开核稿，清空上一轮的“已移除/已替换”记录
                  setRemovedProofreadErrorIds(new Set());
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
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '6px' }}>
                  <path d="m11,23.5c0,.276-.224.5-.5.5h-6c-2.481,0-4.5-2.019-4.5-4.5V4.501C0,2.02,2.018,0,4.5,0h11c2.481,0,4.5,2.018,4.5,4.499v3c0,.276-.223.5-.5.5s-.5-.224-.5-.5v-3c0-1.93-1.571-3.5-3.5-3.5H4.5c-1.93,0-3.5,1.571-3.5,3.501v14.999c0,1.93,1.571,3.5,3.5,3.5h6c.276,0,.5.224.5.5Zm12.854.354c-.098.098-.226.146-.354.146s-.256-.049-.354-.146l-3.423-3.423c-1.137.976-2.611,1.569-4.224,1.569-3.584,0-6.5-2.916-6.5-6.5s2.916-6.5,6.5-6.5,6.5,2.916,6.5,6.5c0,1.612-.594,3.086-1.569,4.224l3.423,3.423c.195.195.195.512,0,.707Zm-2.854-8.354c0-3.032-2.467-5.5-5.5-5.5s-5.5,2.468-5.5,5.5,2.467,5.5,5.5,5.5,5.5-2.468,5.5-5.5ZM6.5,5h-2c-.276,0-.5.224-.5.5s.224.5.5.5h2c.276,0,.5-.224.5-.5s-.224-.5-.5-.5Zm0,10h-2c-.276,0-.5.224-.5.5s.224.5.5.5h2c.276,0,.5-.224.5-.5s-.224-.5-.5-.5Zm3-10c-.276,0-.5.224-.5.5s.224.5.5.5h6c.276,0,.5-.224.5-.5s-.224-.5-.5-.5h-6Zm-3,5h-2c-.276,0-.5.224-.5.5s.224.5.5.5h2c.276,0,.5-.224.5-.5s-.224-.5-.5-.5Zm11.643,4.131l-2.706,2.618c-.337.33-.886.334-1.223.004l-1.363-1.345c-.196-.194-.513-.192-.707.004-.194.197-.192.514.005.707l1.364,1.347c.362.354.837.531,1.312.531s.951-.178,1.311-.533l2.703-2.614c.198-.192.204-.509.012-.707-.191-.198-.508-.202-.707-.012Z"/>
                </svg>
                智能核稿
              </button>
            </>
          )}
          <button 
            className="toolbar-button" 
            onClick={() => {
              if (!content.trim()) {
                alert('请先输入或粘贴内容');
                return;
              }
              setShowSummaryDrawer(true);
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '6px' }}>
              <path d="M17.5,24H6.5c-2.481,0-4.5-2.019-4.5-4.5V4.5C2,2.019,4.019,0,6.5,0h11c2.481,0,4.5,2.019,4.5,4.5v15c0,2.481-2.019,4.5-4.5,4.5ZM6.5,1c-1.93,0-3.5,1.57-3.5,3.5v15c0,1.93,1.57,3.5,3.5,3.5h11c1.93,0,3.5-1.57,3.5-3.5V4.5c0-1.93-1.57-3.5-3.5-3.5H6.5Zm11.5,4.5c0-.276-.224-.5-.5-.5h-6c-.276,0-.5,.224-.5,.5s.224,.5,.5,.5h6c.276,0,.5-.224,.5-.5Zm0,6c0-.276-.224-.5-.5-.5h-6c-.276,0-.5,.224-.5,.5s.224,.5,.5,.5h6c.276,0,.5-.224,.5-.5Zm0,6c0-.276-.224-.5-.5-.5h-6c-.276,0-.5,.224-.5,.5s.224,.5,.5,.5h6c.276,0,.5-.224,.5-.5ZM8.5,7h-2c-.276,0-.5-.224-.5-.5v-2c0-.276,.224-.5,.5-.5h2c.276,0,.5,.224,.5,.5v2c0,.276-.224,.5-.5,.5Zm-1.5-1h1v-1h-1v1Zm1.5,7h-2c-.276,0-.5-.224-.5-.5v-2c0-.276,.224-.5,.5-.5h2c.276,0,.5,.224,.5,.5v2c0,.276-.224,.5-.5,.5Zm-1.5-1h1v-1h-1v1Zm1.5,7h-2c-.276,0-.5-.224-.5-.5v-2c0-.276,.224-.5,.5-.5h2c.276,0,.5,.224,.5,.5v2c0,.276-.224,.5-.5,.5Zm-1.5-1h1v-1h-1v1Z"/>
            </svg>
            智能摘要
          </button>
          {!showOnlySummary && (
            <>
              <button 
                className="toolbar-button" 
                onClick={handleSmartFormat}
                disabled={isFormatting}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '6px' }}>
                  <path d="M12,3V22.5c0,.83-.67,1.5-1.5,1.5s-1.5-.67-1.5-1.5V3h-3.5c-1.38,0-2.5,1.12-2.5,2.5v1c0,.83-.67,1.5-1.5,1.5s-1.5-.67-1.5-1.5v-1C0,2.47,2.47,0,5.5,0H15.5c3.03,0,5.5,2.47,5.5,5.5v1c0,.83-.67,1.5-1.5,1.5s-1.5-.67-1.5-1.5v-1c0-1.38-1.12-2.5-2.5-2.5h-3.5Zm10.56,16h-1.56v-4h1.56c.86,0,1.29-1.04,.68-1.65l-3.06-3.06c-.38-.38-.99-.38-1.37,0l-3.06,3.06c-.61,.61-.18,1.65,.68,1.65h1.56v4h-1.56c-.86,0-1.29,1.04-.68,1.65l3.06,3.06c.38,.38,.99,.38,1.37,0l3.06-3.06c.61-.61,.18-1.65-.68-1.65Z"/>
                </svg>
                {isFormatting ? '调整中...' : '格式调整'}
              </button>
              <button className="toolbar-button">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '6px' }}>
                  <path d="M3 2H13C13.5523 2 14 2.44772 14 3V13C14 13.5523 13.5523 14 13 14H3C2.44772 14 2 13.5523 2 13V3C2 2.44772 2.44772 2 3 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M5 5H11M5 8H11M5 11H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                转PDF
              </button>
            </>
          )}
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
        
        {activeTab === '开始' && !hideToolbarSecondary && (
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
          contentEditable={!isReadOnly}
          onInput={handleInput}
          onPaste={handlePaste}
          data-placeholder="在此输入或粘贴正文内容..."
          suppressContentEditableWarning
          style={isReadOnly ? { cursor: 'default', userSelect: 'text' } : undefined}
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
          isOpen={showProofreadDialog}
          content={content}
          errors={proofreadErrors}
          onClose={() => {
            setShowProofreadDialog(false);
            setProofreadErrors([]);
            setRemovedProofreadErrorIds(new Set());
          }}
          onContentChange={async (newContent) => {
            onContentChange(newContent);
            // 重新检测错误（因为内容已更改）
            try {
              const errors = await detectProofreadErrors(newContent);
              setProofreadErrors(errors.filter(e => !removedProofreadErrorIds.has(e.id)));
            } catch (error) {
              console.error('重新检测错误失败:', error);
            }
          }}
          onErrorRemove={(errorId) => {
            setRemovedProofreadErrorIds(prev => {
              const next = new Set(prev);
              next.add(errorId);
              return next;
            });
            setProofreadErrors(prev => prev.filter(e => e.id !== errorId));
          }}
        />
      )}
      {showKnowledgeAssistant && (
        <KnowledgeAssistant
          isOpen={showKnowledgeAssistant}
          onClose={() => setShowKnowledgeAssistant(false)}
        />
      )}

      {showSummaryDrawer && (
        <SmartSummaryDrawer
          isOpen={showSummaryDrawer}
          content={content}
          onClose={() => setShowSummaryDrawer(false)}
          onHighlightText={(position: number, length: number) => {
            // 高亮原文中的文本
            if (editorRef.current) {
              const text = editorRef.current.innerText || '';
              if (position < text.length) {
                // 创建范围并选中文本
                const range = document.createRange();
                const selection = window.getSelection();
                
                // 找到对应的文本节点
                const walker = document.createTreeWalker(
                  editorRef.current,
                  NodeFilter.SHOW_TEXT,
                  null
                );
                
                let currentPos = 0;
                let startNode: Node | null = null;
                let startOffset = 0;
                let endNode: Node | null = null;
                let endOffset = 0;
                
                let node;
                while (node = walker.nextNode()) {
                  const nodeLength = node.textContent?.length || 0;
                  if (!startNode && currentPos + nodeLength > position) {
                    startNode = node;
                    startOffset = position - currentPos;
                  }
                  if (currentPos + nodeLength >= position + length) {
                    endNode = node;
                    endOffset = position + length - currentPos;
                    break;
                  }
                  currentPos += nodeLength;
                }
                
                if (startNode && endNode && selection) {
                  try {
                    range.setStart(startNode, startOffset);
                    range.setEnd(endNode, endOffset);
                    selection.removeAllRanges();
                    selection.addRange(range);
                    
                    // 滚动到选中位置
                    range.getBoundingClientRect();
                    editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  } catch (e) {
                    console.error('高亮文本失败:', e);
                  }
                }
              }
            }
          }}
        />
      )}
    </div>
  );
};


