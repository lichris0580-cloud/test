import React, { useState, useCallback, useRef } from 'react';
import { flushSync } from 'react-dom';
import { FormPanel } from './components/FormPanel';
import { EditorPanel } from './components/EditorPanel';
import { AttachmentCheckDialog } from './components/AttachmentCheckDialog';
import { SmartEditDrawer } from './components/SmartEditDrawer';
import { KnowledgeAssistant } from './components/KnowledgeAssistant';
import { extractFieldInfo } from './services/aiService';
import { smartFormatAdjust, analyzeFormat, FormatOptions } from './services/formatService';
// import { checkAttachmentConsistency } from './services/attachmentCheckService'; // 暂时不使用真实校验
import { FormField, FillableField, FormatAnalysisResult, UploadedFile } from './types';
import { AttachmentIssue } from './services/attachmentCheckService';
import './TextEditor.css';

const initialFields: FormField[] = [
  // 发文类型 - 两列布局
  { id: 'company', label: '所在公司', value: '集团公司', required: true, type: 'select', options: ['集团公司', '数科公司', '智科公司'], group: '发文类型', row: 1, span: 1 },
  { id: 'department', label: '所在部门', value: '集团办', required: true, type: 'select', options: ['集团办', '数科公司', '智科公司', '其他部门'], group: '发文类型', row: 1, span: 1 },
  { id: 'external', label: '集团外发文', value: '否', required: true, type: 'radio', options: ['是', '否'], group: '发文类型', row: 2, span: 1 },
  { id: 'level', label: '发文层级', value: '公司', required: true, type: 'radio', options: ['公司', '部门'], group: '发文类型', row: 2, span: 1 },
  { id: 'seal', label: '使用公章', value: '是', required: true, type: 'radio', options: ['是', '否'], group: '发文类型', row: 3, span: 1 },
  { id: 'urgency', label: '紧急程度', value: '普通', required: true, type: 'select', options: ['普通', '紧急', '特急'], group: '发文类型', row: 3, span: 1 },
  { id: 'primaryType', label: '一级类型', value: '', required: false, type: 'select', options: ['红头文件', '普通文件', '其他'], group: '发文类型', row: 4, span: 1 },
  { id: 'secondaryType', label: '二级类型', value: '', required: false, type: 'select', options: ['公司发文', '部门发文', '其他'], group: '发文类型', row: 4, span: 1 },
  { id: 'documentCategory', label: '文种', value: '', required: false, type: 'select', options: ['通知', '公告', '决定', '意见', '函'], group: '发文类型', row: 5, span: 2 },
  // 基础信息（包含密级信息）
  { id: 'title', label: '标题', value: '', required: true, type: 'text', group: '基础信息', row: 1, span: 2 },
  { id: 'mainRecipient', label: '主送', value: '', required: false, type: 'text', group: '基础信息', row: 2, span: 1 },
  { id: 'drafter', label: '拟稿人', value: '', required: true, type: 'text', group: '基础信息', row: 2, span: 1 },
  { id: 'confidentiality', label: '密级', value: '无', required: true, type: 'select', options: ['无', '秘密', '机密', '核心机密', '绝密'], group: '基础信息', row: 3, span: 1 },
  { id: 'disclosureMethod', label: '信息公开方式', value: '公开', required: false, type: 'select', options: ['公开', '内部', '保密'], group: '基础信息', row: 3, span: 1 },
  { id: 'confidentialItems', label: '主密项清单', value: '', required: false, type: 'text', group: '基础信息', row: 4, span: 2 },
  { id: 'confidentialPeriod', label: '保密期限', value: '', required: false, type: 'text', group: '基础信息', row: 5, span: 1 },
  { id: 'distributionScope', label: '分发范围', value: '', required: false, type: 'text', group: '基础信息', row: 5, span: 1 },
  { id: 'attachmentTitle', label: '附件标题', value: '', required: false, type: 'text', group: '基础信息', row: 6, span: 2 },
  { id: 'remarks', label: '备注', value: '', required: false, type: 'textarea', group: '基础信息', row: 7, span: 2 },
];

export const TextEditor: React.FC = () => {
  const [fields, setFields] = useState<FormField[]>(initialFields);
  // 发文页面：正文由用户自行输入/粘贴
  const [editorContent, setEditorContent] = useState<string>('');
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

  // 模拟读取正文文件内容（用于附件检查，未使用但保留以备将来使用）
  /*
  const getBodyContent = useCallback((): string => {
    // 优先使用编辑器内容
    if (editorContent.trim()) {
      return editorContent;
    }
    
    // 如果有正文文件，模拟读取文件内容
    if (bodyFiles.length > 0) {
      // 模拟文件内容，包含附件数量信息（用于测试）
      return `标题：关于2024年度工作总结的通知

部门：数科公司
作者：拟稿人XXX
日期：2024-12-20

这是一份关于年度工作总结的通知文件。文件内容包含多个可识别的字段信息，包括标题、部门、作者和日期等。

请各部门按照要求完成工作总结的撰写和提交工作。

附件：${attachmentFiles.length}个。详见附件1和附件2。`;
    }
    
    // 默认内容
    return '这是一份测试文档。附件：2个。详见附件1和附件2。';
  }, [editorContent, bodyFiles, attachmentFiles]);
  */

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
      
      // 然后逐条回填（放慢节奏，便于展示“解析中”的 UI）
      const FILL_DELAY_MS = 380;
      for (const fillable of fillableFields) {
        flushSync(() => {
          setFields(prev => prev.map(f =>
            f.id === fillable.fieldId ? { ...f, value: fillable.extractedValue } : f
          ));
        });
        // eslint-disable-next-line no-await-in-loop
        await new Promise(resolve => setTimeout(resolve, FILL_DELAY_MS));
      }
      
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
    const emptyFields = fields.filter(f => !f.value);
    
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
          // 然后逐条回填（放慢节奏，便于展示“解析中”的 UI）
          const FILL_DELAY_MS = 320;
          for (const fillable of newFillableFields) {
            flushSync(() => {
              setFields(prev => prev.map(f =>
                f.id === fillable.fieldId ? { ...f, value: fillable.extractedValue } : f
              ));
            });
            // eslint-disable-next-line no-await-in-loop
            await new Promise(resolve => setTimeout(resolve, FILL_DELAY_MS));
          }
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


