import React, { useState, useEffect, useRef } from 'react';
import { FormField, FillableField, UploadedFile } from '../types';
import { FileInfoGroup } from './FileInfoGroup';
import { RecognitionToast } from './RecognitionToast';
import { FormRecognitionProgress, RecognitionStep } from './FormRecognitionProgress';
import './FormPanel.css';
import configurationIcon from '../assets/configuration.png';

interface FormPanelProps {
  fields: FormField[];
  fillableFields: FillableField[];
  onFieldChange: (fieldId: string, value: string) => void;
  onFillField: (fieldId: string, value: string) => void;
  isProcessing?: boolean;
  pasteDetected?: boolean;
  onFileRecognized?: (fillableFields: FillableField[]) => void;
  onFileRecognitionStart?: () => void;
  setPasteDetected?: (value: boolean) => void;
  setIsProcessing?: (value: boolean) => void;
  bodyFiles?: UploadedFile[];
  attachmentFiles?: UploadedFile[];
  referenceFiles?: UploadedFile[];
  onBodyFilesChange?: (files: UploadedFile[]) => void;
  onAttachmentFilesChange?: (files: UploadedFile[]) => void;
  onReferenceFilesChange?: (files: UploadedFile[]) => void;
  onLanguageDetected?: (message: string) => void;
  onLanguageDetecting?: () => void;
  isDetectingLanguage?: boolean;
  languageMessage?: string | null;
  onSubmit?: () => void;
  isCheckingAttachments?: boolean;
  isReceivePage?: boolean;
  enableTranslation?: boolean;
  recognitionStep?: RecognitionStep | null;
  onRecognitionStepChange?: (step: RecognitionStep) => void;
  onRecognitionCancel?: () => void;
  recognitionAbortSignal?: AbortSignal;
  onRecognitionError?: (error: Error | 'timeout') => void;
  isRecognitionFadingOut?: boolean;
  lastActiveStep?: RecognitionStep | null;
  smartFillEnabled?: boolean;
  smartFillMode?: 'quality' | 'speed';
  onSmartFillEnabledChange?: (enabled: boolean) => void;
  onSmartFillModeChange?: (mode: 'quality' | 'speed') => void;
}

export const FormPanel: React.FC<FormPanelProps> = ({
  fields,
  fillableFields,
  onFieldChange,
  onFillField,
  isProcessing = false,
  pasteDetected = false,
  onFileRecognized,
  onFileRecognitionStart,
  setPasteDetected,
  setIsProcessing,
  bodyFiles,
  attachmentFiles,
  referenceFiles,
  onBodyFilesChange,
  onAttachmentFilesChange,
  onReferenceFilesChange,
  onLanguageDetected,
  onLanguageDetecting,
  isReceivePage = false,
  enableTranslation = true,
  isDetectingLanguage = false,
  languageMessage = null,
  recognitionStep = null,
  onRecognitionStepChange,
  onRecognitionCancel,
  recognitionAbortSignal,
  onRecognitionError,
  isRecognitionFadingOut = false,
  lastActiveStep = null,
  smartFillEnabled = true,
  smartFillMode = 'quality',
  onSmartFillEnabledChange,
  onSmartFillModeChange
}) => {

  const renderField = (field: FormField) => {
    const isEmpty = !field.value;

    return (
      <div key={field.id} className={`form-field ${isEmpty ? 'empty' : ''}`}>
        <label htmlFor={field.id}>
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>

        {field.type === 'textarea' ? (
          <textarea
            id={field.id}
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={field.id === 'attachmentTitle' ? '上传附件时标题将自动填充,可手动修改' : `请填写${field.label}`}
            rows={3}
          />
        ) : field.type === 'select' ? (
          <div className="select-wrapper">
            <select
              id={field.id}
              value={field.value}
              onChange={(e) => onFieldChange(field.id, e.target.value)}
            >
              {field.id === 'primaryType' || field.id === 'secondaryType' || field.id === 'documentCategory' ? (
                <option value="">请选择{field.label}</option>
              ) : (
                <option value="">请选择</option>
              )}
              {field.options?.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        ) : field.type === 'radio' ? (
          <div className="radio-group">
            {field.options?.map(opt => (
              <label key={opt} className="radio-label">
                <input
                  type="radio"
                  name={field.id}
                  value={opt}
                  checked={field.value === opt}
                  onChange={(e) => onFieldChange(field.id, e.target.value)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : (
          <input
            id={field.id}
            type={field.type}
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={
              field.id === 'title' 
                ? '请填写标题' 
                : field.type === 'date'
                ? `请选择${field.label}`
                : field.id === 'incomingDocNumber'
                ? '请填写来文字号'
                : `请输入${field.label}`
            }
          />
        )}
      </div>
    );
  };

  // 获取分组内的可填充字段
  const getGroupFillableFields = (groupName: string): FillableField[] => {
    const groupFieldIds = fields.filter(f => f.group === groupName).map(f => f.id);
    return fillableFields.filter(f => groupFieldIds.includes(f.fieldId));
  };

  // 分组组件（带填充菜单）
  const GroupWithFillMenu: React.FC<{
    groupName: string;
    groupFields: FormField[];
    hasFillableFields: boolean;
    groupFillableFields: FillableField[];
    fields: FormField[];
    onFillField: (fieldId: string, value: string) => void;
    renderField: (field: FormField) => React.ReactNode;
  }> = ({
    groupName,
    groupFields,
    hasFillableFields: _hasFillableFields,
    groupFillableFields: _groupFillableFields,
    fields: _fields,
    onFillField: _onFillField,
    renderField
  }) => {
    const [showFillMenu, setShowFillMenu] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
          setShowFillMenu(false);
        }
      };

      if (showFillMenu) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
          document.removeEventListener('mousedown', handleClickOutside);
        };
      }
    }, [showFillMenu]);

    return (
      <div className="form-group">
        <div className="group-header">
          <span className="group-icon">●</span>
          <h3 className="group-title">{groupName}</h3>
          <div className="group-header-actions">
            {(groupName === '发文类型' || groupName === '收文类型') && (
              <div className="group-header-buttons">
                <button className="header-action-button">填写向导</button>
                <button className="header-action-button">存为常用类型</button>
                <button className="header-action-button">{isReceivePage ? '历史收文类型' : '历史发文类型'}</button>
              </div>
            )}
            <button
              className="collapse-button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? '展开' : '收缩'}
            >
              <span className={`collapse-icon ${isCollapsed ? 'collapsed' : ''}`}>▼</span>
            </button>
          </div>
        </div>
        {!isCollapsed && (
          <div className="group-fields">
          {(() => {
            // 按行分组字段
            const fieldsByRow: Record<number, FormField[]> = {};
            groupFields.forEach(field => {
              const row = field.row || 999; // 没有row的字段放在最后
              if (!fieldsByRow[row]) {
                fieldsByRow[row] = [];
              }
              fieldsByRow[row].push(field);
            });

            // 按行号排序并渲染
            return Object.keys(fieldsByRow)
              .map(Number)
              .sort((a, b) => a - b)
              .map(row => (
                <div key={row} className="form-row">
                  {fieldsByRow[row].map(field => (
                    <div
                      key={field.id}
                      className={`form-field-wrapper ${field.span === 2 ? 'span-full' : 'span-half'}`}
                    >
                      {renderField(field)}
                    </div>
                  ))}
                </div>
              ));
          })()}
          </div>
        )}
      </div>
    );
  };

  // 文件信息分组包装组件（带收缩功能）
  const FileInfoGroupWrapper: React.FC<{ 
    onFieldChange?: (fieldId: string, value: string) => void;
    fields: FormField[];
    onFillField: (fieldId: string, value: string) => void;
    onFileRecognized?: (fillableFields: FillableField[]) => void;
    onFileRecognitionStart?: () => void;
    setPasteDetected?: (value: boolean) => void;
    setIsProcessing?: (value: boolean) => void;
    bodyFiles?: UploadedFile[];
    attachmentFiles?: UploadedFile[];
    referenceFiles?: UploadedFile[];
    onBodyFilesChange?: (files: UploadedFile[]) => void;
    onAttachmentFilesChange?: (files: UploadedFile[]) => void;
    onReferenceFilesChange?: (files: UploadedFile[]) => void;
    onLanguageDetected?: (message: string) => void;
    onLanguageDetecting?: () => void;
    onRecognitionStepChange?: (step: 'upload' | 'parse' | 'analyze' | 'complete' | 'timeout' | 'error') => void;
    recognitionAbortSignal?: AbortSignal;
    onRecognitionError?: (error: Error | 'timeout') => void;
  }> = React.memo(({ 
    onFieldChange, 
    fields: _fields, 
    onFillField: _onFillField, 
    onFileRecognized, 
    onFileRecognitionStart, 
    setPasteDetected, 
    setIsProcessing,
    bodyFiles,
    attachmentFiles,
    referenceFiles,
    onBodyFilesChange,
    onAttachmentFilesChange,
    onReferenceFilesChange,
    onLanguageDetected,
    onLanguageDetecting,
    onRecognitionStepChange,
    recognitionAbortSignal,
    onRecognitionError
  }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [showAiConfig, setShowAiConfig] = useState(false);
    const popRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const onDocClick = (e: MouseEvent) => {
        if (popRef.current && !popRef.current.contains(e.target as Node)) {
          setShowAiConfig(false);
        }
      };
      if (showAiConfig) {
        document.addEventListener('mousedown', onDocClick);
        return () => document.removeEventListener('mousedown', onDocClick);
      }
    }, [showAiConfig]);
    
    return (
      <div className="form-group file-info-wrapper">
        <div className="group-header">
          {isReceivePage && (
            <div className="ai-config-area ai-config-area-left" ref={popRef}>
              <button
                type="button"
                className="ai-config-button"
                title="AI配置"
                onClick={() => setShowAiConfig(v => !v)}
              >
                <img className="ai-config-icon" src={configurationIcon} alt="" />
              </button>
              {showAiConfig && (
                <div className="ai-config-popover">
                  <div className="ai-config-title">智能填写</div>
                  <div className="ai-config-options">
                    <label className="ai-config-radio">
                      <input
                        type="radio"
                        name="receive-smartfill"
                        checked={smartFillEnabled && smartFillMode === 'quality'}
                        onChange={() => {
                          onSmartFillEnabledChange?.(true);
                          onSmartFillModeChange?.('quality');
                        }}
                      />
                      <span className="ai-config-radio-main">效果优先</span>
                      <span
                        className="ai-config-help"
                        role="img"
                        aria-label="说明"
                        data-tip="采用 qwen 多模态模型，对上传文件的所有页面做扫描解析，识别更全面但耗时略长。"
                      >
                        ?
                      </span>
                    </label>
                    <label className="ai-config-radio">
                      <input
                        type="radio"
                        name="receive-smartfill"
                        checked={smartFillEnabled && smartFillMode === 'speed'}
                        onChange={() => {
                          onSmartFillEnabledChange?.(true);
                          onSmartFillModeChange?.('speed');
                        }}
                      />
                      <span className="ai-config-radio-main">速度优先</span>
                      <span
                        className="ai-config-help"
                        role="img"
                        aria-label="说明"
                        data-tip="同样采用 qwen 多模态模型，但仅解析部分关键页面（首页 + 盖章页 + 盖章前一页），PDF 页数 > 10 时速度提升更明显。"
                      >
                        ?
                      </span>
                    </label>
                    <label className="ai-config-radio">
                      <input
                        type="radio"
                        name="receive-smartfill"
                        checked={!smartFillEnabled}
                        onChange={() => onSmartFillEnabledChange?.(false)}
                      />
                      <span className="ai-config-radio-main">关闭智能填写</span>
                      <span
                        className="ai-config-help"
                        role="img"
                        aria-label="说明"
                        data-tip="不触发收文表单智能填写（粘贴/上传后不自动识别、不自动回填）。"
                      >
                        ?
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
          <span className="group-icon">●</span>
          <h3 className="group-title">文件信息</h3>
          <div className="group-header-actions">
            <button
              className="collapse-button"
              onClick={() => setIsCollapsed(!isCollapsed)}
              title={isCollapsed ? '展开' : '收缩'}
            >
              <span className={`collapse-icon ${isCollapsed ? 'collapsed' : ''}`}>▼</span>
            </button>
          </div>
        </div>
        {!isCollapsed && (
          <FileInfoGroup 
            key="file-info-group" 
            onFieldChange={onFieldChange}
            fields={fields}
            onFileRecognized={onFileRecognized}
            onFileRecognitionStart={onFileRecognitionStart}
            setPasteDetected={setPasteDetected}
            setIsProcessing={setIsProcessing}
            bodyFiles={bodyFiles}
            attachmentFiles={attachmentFiles}
            referenceFiles={referenceFiles}
            onBodyFilesChange={onBodyFilesChange}
            onAttachmentFilesChange={onAttachmentFilesChange}
            onReferenceFilesChange={onReferenceFilesChange}
            onLanguageDetected={onLanguageDetected}
            onLanguageDetecting={onLanguageDetecting}
            isReceivePage={isReceivePage}
            enableTranslation={enableTranslation}
            smartFillEnabled={smartFillEnabled}
            onRecognitionStepChange={onRecognitionStepChange}
            recognitionAbortSignal={recognitionAbortSignal}
            onRecognitionError={onRecognitionError}
          />
        )}
      </div>
    );
  });

  // 按分组组织字段
  const groupedFields = fields.reduce((acc, field) => {
    const group = field.group || '其他';
    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push(field);
    return acc;
  }, {} as Record<string, FormField[]>);

  return (
    <>
      <RecognitionToast
        isProcessing={isProcessing}
        pasteDetected={pasteDetected}
        fillableFieldsCount={fillableFields.length}
        isDetectingLanguage={isDetectingLanguage}
        languageMessage={languageMessage}
      />
      <FormRecognitionProgress
        currentStep={recognitionStep}
        isVisible={recognitionStep !== null}
        onCancel={onRecognitionCancel}
        canCancel={recognitionStep !== 'complete'}
        isFadingOut={isRecognitionFadingOut}
        lastActiveStep={lastActiveStep}
      />
      <div className="form-panel">
        <div className="form-header">
          <h1 className="form-title">{isReceivePage ? '数科公司收文' : '数科公司发文'}</h1>
        </div>
      <div className="form-content">
        {Object.entries(groupedFields).map(([groupName, groupFields]) => {
          const groupFillableFields = getGroupFillableFields(groupName);
          const hasFillableFields = groupFillableFields.length > 0;
          
          return (
            <GroupWithFillMenu
              key={groupName}
              groupName={groupName}
              groupFields={groupFields}
              hasFillableFields={hasFillableFields}
              groupFillableFields={groupFillableFields}
              fields={fields}
              onFillField={onFillField}
              renderField={renderField}
            />
          );
        })}
        <FileInfoGroupWrapper 
          onFieldChange={onFieldChange}
          fields={fields}
          onFillField={onFillField}
          onFileRecognized={onFileRecognized}
          onFileRecognitionStart={onFileRecognitionStart}
          setPasteDetected={setPasteDetected}
          setIsProcessing={setIsProcessing}
          bodyFiles={bodyFiles}
          attachmentFiles={attachmentFiles}
          referenceFiles={referenceFiles}
          onBodyFilesChange={onBodyFilesChange}
          onAttachmentFilesChange={onAttachmentFilesChange}
          onReferenceFilesChange={onReferenceFilesChange}
          onLanguageDetected={onLanguageDetected}
          onLanguageDetecting={onLanguageDetecting}
            onRecognitionStepChange={onRecognitionStepChange}
            recognitionAbortSignal={recognitionAbortSignal}
            onRecognitionError={onRecognitionError}
          />
      </div>
    </div>
    </>
  );
};


