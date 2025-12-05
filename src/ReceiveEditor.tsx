import React, { useState, useCallback, useRef } from 'react';
import { FormPanel } from './components/FormPanel';
import { EditorPanel } from './components/EditorPanel';
import { AttachmentCheckDialog } from './components/AttachmentCheckDialog';
import { SmartEditDrawer } from './components/SmartEditDrawer';
import { KnowledgeAssistant } from './components/KnowledgeAssistant';
import { extractFieldInfo } from './services/aiService';
import { smartFormatAdjust, analyzeFormat, FormatOptions } from './services/formatService';
import { FormField, FillableField, FormatAnalysisResult, UploadedFile } from './types';
import { AttachmentIssue } from './services/attachmentCheckService';
import './TextEditor.css';

const initialFields: FormField[] = [
  // 基础信息
  { id: 'title', label: '标题', value: '', required: true, type: 'text', group: '基础信息', row: 1, span: 2 },
  { id: 'documentCode', label: '文件编码', value: '092-GN-A-2025-RU-005', required: true, type: 'text', group: '基础信息', row: 2, span: 1 },
  { id: 'incomingDocNumber', label: '来文字号', value: '', required: false, type: 'text', group: '基础信息', row: 2, span: 1 },
  { id: 'receiveDate', label: '收文日期', value: '2025-11-14', required: true, type: 'date', group: '基础信息', row: 3, span: 1 },
  { id: 'originalDocDate', label: '原文日期', value: '', required: true, type: 'date', group: '基础信息', row: 3, span: 1 },
  { id: 'issuingAuthority', label: '来文机关', value: '', required: true, type: 'text', group: '基础信息', row: 4, span: 2 },
  { id: 'receiveSource', label: '收文来源', value: '集团外', required: true, type: 'radio', options: ['集团外', '集团内'], group: '基础信息', row: 5, span: 1 },
  { id: 'documentType', label: '文件类型', value: '', required: true, type: 'select', options: ['红头文件', '普通文件', '其他'], group: '基础信息', row: 5, span: 1 },
  { id: 'publishToColumn', label: '是否发布到专栏', value: '是', required: false, type: 'radio', options: ['是', '否'], group: '基础信息', row: 6, span: 2 },
  { id: 'confidentiality', label: '密级', value: '无', required: true, type: 'select', options: ['无', '秘密', '机密', '核心机密', '绝密'], group: '基础信息', row: 7, span: 1 },
  { id: 'disclosureMethod', label: '公开方式', value: '公开', required: true, type: 'select', options: ['公开', '内部', '保密'], group: '基础信息', row: 7, span: 1 },
  { id: 'urgencyLevel', label: '紧急程度', value: '普通', required: false, type: 'select', options: ['普通', '紧急', '特急'], group: '基础信息', row: 8, span: 1 },
  { id: 'pageCount', label: '页数', value: '', required: true, type: 'text', group: '基础信息', row: 8, span: 1 },
  { id: 'attachmentTitle', label: '附件标题', value: '', required: false, type: 'textarea', group: '基础信息', row: 9, span: 2 },
  { id: 'remarks', label: '备注', value: '', required: false, type: 'textarea', group: '基础信息', row: 10, span: 2 },
];

export const ReceiveEditor: React.FC = () => {
  const [fields, setFields] = useState<FormField[]>(initialFields);
  const [editorContent, setEditorContent] = useState<string>(`<h1 style="text-align: center; font-weight: bold; font-size: 24px; margin: 24px 0; color: #004A86; letter-spacing: 2px; border-bottom: 2px solid #0069AC; padding-bottom: 8px;">关于2024年度工作总结的通知</h1>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">各部门、各单位：</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">为全面总结2024年度工作，科学谋划2025年工作，现就做好年度工作总结有关事项通知如下：</p>

<h2 style="font-weight: bold; font-size: 19px; margin: 18px 0; color: #0069AC; letter-spacing: 1px;">一、总结内容</h2>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（一）主要工作完成情况。全面梳理本部门、本单位2024年度各项工作任务完成情况，重点总结主要工作成效、亮点特色和创新做法。</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（二）存在问题和不足。客观分析工作中存在的问题和不足，深入查找原因，提出改进措施。</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（三）2025年工作思路。结合工作实际，提出2025年工作思路、目标任务和具体措施。</p>

<h2 style="font-weight: bold; font-size: 19px; margin: 18px 0; color: #0069AC; letter-spacing: 1px;">二、工作要求</h2>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（一）高度重视。各部门、各单位要高度重视年度工作总结，主要负责人要亲自组织、亲自把关，确保总结质量。</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（二）实事求是。总结要实事求是，客观全面，既要肯定成绩，也要指出问题，避免空话套话。</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">（三）按时报送。请各部门、各单位于2024年12月31日前将工作总结报送至集团办公室。</p>

<p style="margin: 10px 0; text-indent: 2em; line-height: 2; font-size: 14px; color: #333;">特此通知。</p>

<p style="margin: 30px 0 10px 0; text-align: right; line-height: 2; font-size: 14px; color: #333;">数科公司</p>
<p style="margin: 10px 0; text-align: right; line-height: 2; font-size: 14px; color: #333;">2024年12月20日</p>`);
  const [fillableFields, setFillableFields] = useState<FillableField[]>([]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [pasteDetected, setPasteDetected] = useState<boolean>(false);
  const [isAnalyzingFormat, setIsAnalyzingFormat] = useState<boolean>(false);
  const [formatAnalysis, setFormatAnalysis] = useState<FormatAnalysisResult | null>(null);
  const [isLeftPanelCollapsed, setIsLeftPanelCollapsed] = useState<boolean>(false);
  
  // 文件列表状态提升到父组件，避免组件重新挂载时丢失
  const [bodyFiles, setBodyFiles] = useState<UploadedFile[]>([]);
  const [attachmentFiles, setAttachmentFiles] = useState<UploadedFile[]>([]);
  const [referenceFiles, setReferenceFiles] = useState<UploadedFile[]>([]);
  
  // 语言检测状态
  const [isDetectingLanguage, setIsDetectingLanguage] = useState<boolean>(false);
  const [languageMessage, setLanguageMessage] = useState<string | null>(null);
  
  // 附件检查状态
  const [attachmentCheckIssues, setAttachmentCheckIssues] = useState<AttachmentIssue[]>([]);
  const [showAttachmentCheckDialog, setShowAttachmentCheckDialog] = useState<boolean>(false);
  const [isCheckingAttachments, setIsCheckingAttachments] = useState<boolean>(false);

  // 智能编辑抽屉状态
  const [showSmartEditDrawer, setShowSmartEditDrawer] = useState<boolean>(false);
  const [smartEditMode, setSmartEditMode] = useState<'draft' | 'polish' | 'continue' | 'expand' | 'summarize'>('draft');
  const [selectedText, setSelectedText] = useState<string>('');

  // 知识助手状态
  const [showKnowledgeAssistant, setShowKnowledgeAssistant] = useState<boolean>(false);
  const [floatButtonPosition, setFloatButtonPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const floatButtonRef = useRef<HTMLButtonElement>(null);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // 处理字段值变化
  const handleFieldChange = useCallback((fieldId: string, value: string) => {
    setFields(prev => prev.map(f => 
      f.id === fieldId ? { ...f, value } : f
    ));
    
    // 如果字段被手动填写，移除对应的可填充提示
    if (value) {
      setFillableFields(prev => prev.filter(f => f.fieldId !== fieldId));
    }
  }, []);

  // 处理字段填充
  const handleFillField = useCallback((fieldId: string, value: string) => {
    handleFieldChange(fieldId, value);
    // 填充后移除提示
    setFillableFields(prev => prev.filter(f => f.fieldId !== fieldId));
  }, [handleFieldChange]);

  // 处理格式调整
  const handleFormatAdjust = useCallback(async (options: FormatOptions) => {
    // 格式调整不使用 isProcessing，避免触发字段识别提示
    try {
      const result = await smartFormatAdjust(editorContent, options);
      if (result.success && result.formattedContent) {
        setEditorContent(result.formattedContent);
      } else {
        throw new Error(result.message || '格式调整失败');
      }
    } catch (error) {
      console.error('格式调整失败:', error);
      throw error;
    }
  }, [editorContent]);

  // 处理格式分析提示的关闭
  const handleDismissFormatAnalysis = useCallback(() => {
    setFormatAnalysis(null);
  }, []);

  // 处理文件识别开始
  const handleFileRecognitionStart = useCallback(() => {
    setPasteDetected(true);
    setIsProcessing(true);
    setFillableFields([]);
  }, []);

  // 处理语言检测开始
  const handleLanguageDetecting = useCallback(() => {
    setIsDetectingLanguage(true);
    setLanguageMessage(null);
  }, []);

  // 处理语言检测结果
  const handleLanguageDetected = useCallback((message: string) => {
    setIsDetectingLanguage(false);
    if (message) {
      setLanguageMessage(message);
      // 3秒后自动消失
      setTimeout(() => {
        setLanguageMessage(null);
      }, 3000);
    } else {
      // 如果传入空字符串，直接清除消息
      setLanguageMessage(null);
    }
  }, []);

  // 实际提交操作
  const handleActualSubmit = useCallback(() => {
    // 这里执行实际的提交逻辑
    console.log('提交表单:', { fields, bodyFiles, attachmentFiles, editorContent });
    alert('提交成功！');
    // 可以在这里调用实际的API
  }, [fields, bodyFiles, attachmentFiles, editorContent]);

  // 处理附件一致性检查
  const handleSubmit = useCallback(async () => {
    // 检查是否有正文文件
    if (bodyFiles.length === 0 && !editorContent.trim()) {
      alert('请先上传正文文件或输入正文内容');
      return;
    }

    setIsCheckingAttachments(true);
    setShowAttachmentCheckDialog(false);
    setAttachmentCheckIssues([]);

    // 模拟检查延迟
    await new Promise(resolve => setTimeout(resolve, 500));

    // 直接显示模拟的错误提示（用于测试UI）- 只显示数量问题
    const mockIssues: AttachmentIssue[] = [
      {
        type: 'count_mismatch',
        message: '正文中提及的附件数量与实际附件数量不一致，请检查正文内容或补充缺失的附件',
        fileName: ''
      }
    ];

    setAttachmentCheckIssues(mockIssues);
    setShowAttachmentCheckDialog(true);
    setIsCheckingAttachments(false);
  }, [bodyFiles, editorContent]);

  // 处理忽略并提交
  const handleIgnoreAndSubmit = useCallback(() => {
    setShowAttachmentCheckDialog(false);
    setAttachmentCheckIssues([]);
    handleActualSubmit();
  }, [handleActualSubmit]);

  // 处理取消提交
  const handleCancelSubmit = useCallback(() => {
    setShowAttachmentCheckDialog(false);
    setAttachmentCheckIssues([]);
  }, []);

  // 处理文件识别结果
  const handleFileRecognized = useCallback(async (fillableFields: FillableField[]) => {
    if (fillableFields.length === 0) {
      setPasteDetected(false);
      setIsProcessing(false);
      return;
    }

    try {
      // 先设置fillableFields用于显示提示
      setFillableFields(fillableFields);
      
      // 然后自动填充所有识别到的字段
      fillableFields.forEach(fillable => {
        setFields(prev => prev.map(f => 
          f.id === fillable.fieldId ? { ...f, value: fillable.extractedValue } : f
        ));
      });
      
      // 3秒后清空fillableFields并隐藏提示
      setTimeout(() => {
        setFillableFields([]);
        setPasteDetected(false);
      }, 3000);
    } catch (error) {
      console.error('文件识别处理失败:', error);
      setPasteDetected(false);
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // 处理智能拟稿插入/覆盖
  const handleDraftInsert = useCallback((content: string, mode: 'replace' | 'insert') => {
    if (mode === 'replace') {
      setEditorContent(content);
    } else {
      // 插入模式：在当前位置插入，如果没有内容则直接设置
      setEditorContent(prev => prev ? prev + '\n\n' + content : content);
    }
  }, []);

  // 处理粘贴事件
  const handlePaste = useCallback(async (pastedText: string) => {
    // 检查哪些字段是空的
    const emptyFields = fields.filter(f => !f.value && f.required);
    
    // 开始格式分析
    setIsAnalyzingFormat(true);
    setFormatAnalysis(null);

    // 如果有空字段，进行字段识别
    if (emptyFields.length > 0) {
      setPasteDetected(true);
      setIsProcessing(true);
      setFillableFields([]);
      
      try {
        const results = await extractFieldInfo(pastedText, emptyFields);
        const newFillableFields: FillableField[] = results.map(result => {
          const field = fields.find(f => f.id === result.fieldId);
          return {
            fieldId: result.fieldId,
            label: field?.label || result.fieldId,
            extractedValue: result.extractedValue,
            confidence: result.confidence
          };
        });
        
        if (newFillableFields.length > 0) {
          // 先设置fillableFields用于显示提示
          setFillableFields(newFillableFields);
          // 然后自动填充所有识别到的字段
          newFillableFields.forEach(fillable => {
            setFields(prev => prev.map(f => 
              f.id === fillable.fieldId ? { ...f, value: fillable.extractedValue } : f
            ));
          });
          // 3秒后清空fillableFields并隐藏提示
          setTimeout(() => {
            setFillableFields([]);
            setPasteDetected(false);
          }, 3000);
        } else {
          // 没有识别到可填充字段，不显示提示
          setPasteDetected(false);
        }
      } catch (error) {
        console.error('AI识别失败:', error);
        setPasteDetected(false);
      } finally {
        setIsProcessing(false);
      }
    }

    // 格式分析（无论是否有空字段都进行）
    try {
      const analysis = await analyzeFormat(pastedText);
      setIsAnalyzingFormat(false);
      
      // 如果有格式调整建议，显示提示
      if (analysis && analysis.suggestions && analysis.suggestions.length > 0) {
        setFormatAnalysis(analysis);
      } else {
        // 如果没有建议，清空格式分析状态
        setFormatAnalysis(null);
      }
    } catch (error) {
      console.error('格式分析失败:', error);
      setIsAnalyzingFormat(false);
      setFormatAnalysis(null);
    }
  }, [fields, handleFieldChange]);

  return (
    <div className="text-editor-container">
      <div className="text-editor-layout">
        <div className={`left-panel ${isLeftPanelCollapsed ? 'collapsed' : ''}`}>
          <FormPanel
            fields={fields}
            fillableFields={fillableFields}
            onFieldChange={handleFieldChange}
            onFillField={handleFillField}
            isProcessing={isProcessing}
            pasteDetected={pasteDetected}
            onFileRecognized={handleFileRecognized}
            onFileRecognitionStart={handleFileRecognitionStart}
            setPasteDetected={setPasteDetected}
            setIsProcessing={setIsProcessing}
            bodyFiles={bodyFiles}
            attachmentFiles={attachmentFiles}
            referenceFiles={referenceFiles}
            onBodyFilesChange={setBodyFiles}
            onAttachmentFilesChange={setAttachmentFiles}
            onReferenceFilesChange={setReferenceFiles}
            onLanguageDetected={handleLanguageDetected}
            onLanguageDetecting={handleLanguageDetecting}
            isDetectingLanguage={isDetectingLanguage}
            languageMessage={languageMessage}
            onSubmit={handleSubmit}
            isCheckingAttachments={isCheckingAttachments}
            isReceivePage={true}
          />
        </div>
        <div className={`right-panel ${isLeftPanelCollapsed ? 'expanded' : ''}`}>
          <EditorPanel
            content={editorContent}
            onContentChange={setEditorContent}
            onPaste={handlePaste}
            isAnalyzingFormat={isAnalyzingFormat}
            formatAnalysis={formatAnalysis}
            onFormatAdjust={handleFormatAdjust}
            onDismissFormatAnalysis={handleDismissFormatAnalysis}
            isLeftPanelCollapsed={isLeftPanelCollapsed}
            onLeftPanelCollapseChange={setIsLeftPanelCollapsed}
            onOpenSmartEditDrawer={(mode, text) => {
              setSmartEditMode(mode);
              setSelectedText(text || '');
              setShowSmartEditDrawer(true);
            }}
            isReadOnly={true}
            showOnlySummary={true}
            hideToolbarSecondary={true}
          />
        </div>
      </div>
      
      {/* 全局底部栏 */}
      <div className="global-footer">
        <div className="global-footer-left">
          <button className="footer-button">查看流程图</button>
          <button className="footer-button">表单日志</button>
          <button 
            className="footer-button primary" 
            onClick={handleSubmit}
            disabled={isCheckingAttachments}
          >
            {isCheckingAttachments ? '检查中...' : '保存'}
          </button>
        </div>
        <div className="global-footer-right">
          <button 
            className="submit-button" 
            onClick={handleSubmit}
            disabled={isCheckingAttachments}
          >
            {isCheckingAttachments ? '检查中...' : '提交'}
          </button>
        </div>
      </div>
      
      {showAttachmentCheckDialog && (
        <AttachmentCheckDialog
          issues={attachmentCheckIssues}
          onIgnore={handleIgnoreAndSubmit}
          onCancel={handleCancelSubmit}
        />
      )}

      {showSmartEditDrawer && (
        <SmartEditDrawer
          isOpen={showSmartEditDrawer}
          onClose={() => setShowSmartEditDrawer(false)}
          onInsert={handleDraftInsert}
          initialMode={smartEditMode}
          selectedText={selectedText}
        />
      )}

      {/* 浮动知识助手按钮 */}
      <button
        ref={floatButtonRef}
        className="knowledge-assistant-float-button"
        style={{
          left: floatButtonPosition.x || undefined,
          bottom: floatButtonPosition.y || 24,
          right: floatButtonPosition.x ? undefined : 24,
          top: floatButtonPosition.y ? undefined : undefined
        }}
          onMouseDown={(e) => {
            if (e.button !== 0) return; // 只处理左键
            e.preventDefault();
            isDraggingRef.current = false;
            
            const button = floatButtonRef.current;
            if (!button) return;
            
            const rect = button.getBoundingClientRect();
            // 记录鼠标相对于按钮的偏移
            dragStartPosRef.current = {
              x: e.clientX - rect.left,
              y: e.clientY - rect.top
            };
            
            const handleMouseMove = (moveEvent: MouseEvent) => {
              isDraggingRef.current = true;
              
              // 计算新位置（基于鼠标位置减去偏移）
              const newLeft = moveEvent.clientX - dragStartPosRef.current.x;
              const newBottom = window.innerHeight - (moveEvent.clientY - dragStartPosRef.current.y) - 56;
              
              // 限制在窗口内
              const maxLeft = window.innerWidth - 56;
              const maxBottom = window.innerHeight - 56;
              const minLeft = 0;
              const minBottom = 0;
              
              setFloatButtonPosition({
                x: Math.max(minLeft, Math.min(maxLeft, newLeft)),
                y: Math.max(minBottom, Math.min(maxBottom, newBottom))
              });
            };
            const handleMouseUp = () => {
              document.removeEventListener('mousemove', handleMouseMove);
              document.removeEventListener('mouseup', handleMouseUp);
              
              // 如果只是点击（没有拖拽），切换弹窗显示状态
              setTimeout(() => {
                if (!isDraggingRef.current) {
                  setShowKnowledgeAssistant(prev => !prev);
                }
                isDraggingRef.current = false;
              }, 100);
            };
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
          }}
          title="知识助手（可拖拽）"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="m21 21.5v2c0 .276-.224.5-.5.5s-.5-.224-.5-.5v-2c0-1.93-1.57-3.5-3.5-3.5h-9c-1.93 0-3.5 1.57-3.5 3.5v2c0 .276-.224.5-.5.5s-.5-.224-.5-.5v-2c0-2.481 2.019-4.5 4.5-4.5h9c2.481 0 4.5 2.019 4.5 4.5zm1-14v3c0 .827-.673 1.5-1.5 1.5h-.776c-.621 1.742-2.271 3-4.224 3h-7c-1.953 0-3.602-1.258-4.224-3h-.776c-.827 0-1.5-.673-1.5-1.5v-3c0-.827.673-1.5 1.5-1.5h.551c.252-2.244 2.139-4 4.449-4h3v-1.5c0-.276.224-.5.5-.5s.5.224.5.5v1.5h3c2.31 0 4.197 1.756 4.449 4h.551c.827 0 1.5.673 1.5 1.5zm-17.949 3.5c-.019-.166-.051-.329-.051-.5v-3.5h-.5c-.275 0-.5.225-.5.5v3c0 .275.225.5.5.5zm14.949-.5v-4c0-1.93-1.57-3.5-3.5-3.5h-7c-1.93 0-3.5 1.57-3.5 3.5v4c0 1.93 1.57 3.5 3.5 3.5h7c1.93 0 3.5-1.57 3.5-3.5zm2-3c0-.275-.225-.5-.5-.5h-.5v3.5c0 .171-.032.334-.051.5h.551c.275 0 .5-.225.5-.5zm-6-2.5c-.276 0-.5.224-.5.5v6c0 .276.224.5.5.5s.5-.224.5-.5v-6c0-.276-.224-.5-.5-.5zm-2.013 6.402c.062.269-.104.537-.374.601-.263.062-.538-.102-.601-.374l-.38-1.629h-2.265l-.38 1.629c-.063.27-.328.439-.601.374-.27-.063-.437-.332-.374-.601l1.269-5.434c.136-.58.626-.969 1.219-.969s1.083.389 1.219.968l1.269 5.435zm-1.588-2.402-.655-2.805c-.039-.17-.17-.195-.244-.195s-.205.025-.244.196l-.655 2.804z" fill="white"/>
          </svg>
        </button>

      {showKnowledgeAssistant && (
        <KnowledgeAssistant
          isOpen={showKnowledgeAssistant}
          onClose={() => setShowKnowledgeAssistant(false)}
          buttonPosition={floatButtonPosition}
        />
      )}
    </div>
  );
};

