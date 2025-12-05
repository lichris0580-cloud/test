import React from 'react';
import { FormField, UploadedFile } from '../types';
import { SealFileInfoGroup } from './SealFileInfoGroup';
import './SealApplicationFormPanel.css';

interface SealApplicationFormPanelProps {
  fields: FormField[];
  onFieldChange: (fieldId: string, value: string) => void;
  onSubmit?: () => void;
  onSaveDraft?: () => void;
  onShowFlowchart?: () => void;
  sealFiles?: UploadedFile[];
  referenceFiles?: UploadedFile[];
  onSealFilesChange?: (files: UploadedFile[]) => void;
  onReferenceFilesChange?: (files: UploadedFile[]) => void;
}

export const SealApplicationFormPanel: React.FC<SealApplicationFormPanelProps> = ({
  fields,
  onFieldChange,
  onSubmit,
  onSaveDraft,
  onShowFlowchart,
  sealFiles = [],
  referenceFiles = [],
  onSealFilesChange,
  onReferenceFilesChange
}) => {

  const renderField = (field: FormField) => {
    const isEmpty = !field.value;

    return (
      <div key={field.id} className={`seal-form-field ${isEmpty ? 'empty' : ''}`}>
        <label htmlFor={field.id}>
          {field.label}
          {field.required && <span className="required">*</span>}
        </label>

        {field.type === 'textarea' ? (
          <textarea
            id={field.id}
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={`请填写${field.label}`}
            rows={3}
          />
        ) : field.type === 'select' ? (
          <div className="select-wrapper">
            <select
              id={field.id}
              value={field.value}
              onChange={(e) => onFieldChange(field.id, e.target.value)}
            >
              <option value="">请选择</option>
              {field.options?.map(opt => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        ) : field.type === 'date' ? (
          <input
            id={field.id}
            type="date"
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={`请选择${field.label}`}
          />
        ) : field.id === 'fileCount' ? (
          <input
            id={field.id}
            type="number"
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={`请输入${field.label}`}
            min="1"
          />
        ) : (
          <input
            id={field.id}
            type="text"
            value={field.value}
            onChange={(e) => onFieldChange(field.id, e.target.value)}
            placeholder={`请输入${field.label}`}
          />
        )}
      </div>
    );
  };

  // 按分组组织字段（排除意见分组，单独处理）
  const groupedFields = fields.reduce((acc, field) => {
    const group = field.group || '其他';
    // 跳过意见分组，后面单独处理
    if (group === '意见') {
      return acc;
    }
    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push(field);
    return acc;
  }, {} as Record<string, FormField[]>);

  return (
    <div className="seal-form-panel">
      <div className="seal-form-header">
        <h1 className="seal-form-title">用印申请表</h1>
      </div>
      <div className="seal-form-content">
        {Object.entries(groupedFields).map(([groupName, groupFields]) => (
          <div key={groupName} className="seal-form-group">
            <div className="seal-group-header">
              <span className="seal-group-icon">
                {groupName === '申请信息' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="8" r="7" fill="#4a90e2"/>
                    <text x="8" y="11" textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">i</text>
                  </svg>
                ) : groupName === '文件信息' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="8" r="7" fill="#4a90e2"/>
                    <path d="M5 6h6M5 8h6M5 10h4" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                ) : groupName === '意见' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="8" r="7" fill="#4a90e2"/>
                    <path d="M5 6c0-1 1-2 3-2s3 1 3 2c0 1-1 2-3 2s-3-1-3-2zM8 8v3" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <span>●</span>
                )}
              </span>
              <h3 className="seal-group-title">{groupName}</h3>
            </div>
            <div className="seal-group-fields">
              {(() => {
                // 按行分组字段
                const fieldsByRow: Record<number, FormField[]> = {};
                groupFields.forEach(field => {
                  const row = field.row || 999;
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
                    <div key={row} className="seal-form-row">
                      {fieldsByRow[row].map(field => (
                        <div
                          key={field.id}
                          className={`seal-form-field-wrapper ${field.span === 2 ? 'span-full' : 'span-half'}`}
                        >
                          {renderField(field)}
                        </div>
                      ))}
                    </div>
                  ));
              })()}
            </div>
            {groupName === '申请信息' && fields.find(f => f.id === 'reason' && f.group === '申请信息') && (
              <div className="seal-instruction-text">
                说明:如果您在EPM、OA、UPM系统中已经有相关的审批记录,"是否有审批记录"请选择"是",并上传材料到【参考文件】。
              </div>
            )}
          </div>
        ))}
        {/* 意见分组 */}
        {Object.entries(groupedFields).filter(([groupName]) => groupName === '意见').map(([groupName, groupFields]) => (
          <div key={groupName} className="seal-form-group">
            <div className="seal-group-header">
              <span className="seal-group-icon">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="8" cy="8" r="7" fill="#4a90e2"/>
                  <path d="M5 6c0-1 1-2 3-2s3 1 3 2c0 1-1 2-3 2s-3-1-3-2zM8 8v3" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
                </svg>
              </span>
              <h3 className="seal-group-title">{groupName}</h3>
            </div>
            <div className="seal-group-fields">
              {(() => {
                const fieldsByRow: Record<number, FormField[]> = {};
                groupFields.forEach(field => {
                  const row = field.row || 999;
                  if (!fieldsByRow[row]) {
                    fieldsByRow[row] = [];
                  }
                  fieldsByRow[row].push(field);
                });

                return Object.keys(fieldsByRow)
                  .map(Number)
                  .sort((a, b) => a - b)
                  .map(row => (
                    <div key={row} className="seal-form-row">
                      {fieldsByRow[row].map(field => (
                        <div
                          key={field.id}
                          className={`seal-form-field-wrapper ${field.span === 2 ? 'span-full' : 'span-half'}`}
                        >
                          {renderField(field)}
                        </div>
                      ))}
                    </div>
                  ));
              })()}
            </div>
          </div>
        ))}
        {/* 文件信息分组 */}
        <div className="seal-form-group">
          <div className="seal-group-header">
            <span className="seal-group-icon">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="8" cy="8" r="7" fill="#4a90e2"/>
                <path d="M5 6h6M5 8h6M5 10h4" stroke="white" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
            </span>
            <h3 className="seal-group-title">文件信息</h3>
          </div>
          <div className="seal-group-fields">
            <SealFileInfoGroup
              sealFiles={sealFiles}
              referenceFiles={referenceFiles}
              onSealFilesChange={onSealFilesChange}
              onReferenceFilesChange={onReferenceFilesChange}
            />
          </div>
        </div>
      </div>
      <div className="seal-form-footer">
        <div className="seal-footer-left">
          <button className="seal-footer-button seal-flowchart-button" onClick={onShowFlowchart}>
            流程图
          </button>
          <button className="seal-footer-button seal-save-button" onClick={onSaveDraft}>
            保存
          </button>
        </div>
        <div className="seal-footer-right">
          <button className="seal-footer-button seal-submit-button" onClick={onSubmit}>
            提交
          </button>
        </div>
      </div>
    </div>
  );
};

