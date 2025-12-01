import React, { useState, useEffect } from 'react';
import { ProofreadError } from '../types';
import { replaceError, replaceErrors } from '../services/proofreadService';
import './ProofreadDialog.css';

interface ProofreadDialogProps {
  content: string;
  errors: ProofreadError[];
  onClose: () => void;
  onContentChange: (newContent: string) => void;
  onErrorRemove: (errorId: string) => void;
}

export const ProofreadDialog: React.FC<ProofreadDialogProps> = ({
  content,
  errors,
  onClose,
  onContentChange,
  onErrorRemove,
}) => {
  const [selectedErrors, setSelectedErrors] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<string>('all');
  const [filteredErrors, setFilteredErrors] = useState<ProofreadError[]>(errors);

  useEffect(() => {
    if (filterType === 'all') {
      setFilteredErrors(errors);
    } else {
      setFilteredErrors(errors.filter(e => e.errorType === filterType));
    }
  }, [errors, filterType]);

  const handleToggleError = (errorId: string) => {
    const newSelected = new Set(selectedErrors);
    if (newSelected.has(errorId)) {
      newSelected.delete(errorId);
    } else {
      newSelected.add(errorId);
    }
    setSelectedErrors(newSelected);
  };

  const handleReplace = (errorId: string) => {
    const newContent = replaceError(content, errorId, errors);
    onContentChange(newContent);
    onErrorRemove(errorId);
  };

  const handleReplaceAll = () => {
    if (selectedErrors.size === 0) {
      alert('请先选择要替换的错误');
      return;
    }
    const newContent = replaceErrors(content, Array.from(selectedErrors), errors);
    onContentChange(newContent);
    selectedErrors.forEach(id => onErrorRemove(id));
    setSelectedErrors(new Set());
  };

  const handleBatchRemove = () => {
    if (selectedErrors.size === 0) {
      alert('请先选择要移除的错误');
      return;
    }
    selectedErrors.forEach(id => onErrorRemove(id));
    setSelectedErrors(new Set());
  };

  const handleAddToDictionary = (error: ProofreadError) => {
    // 模拟添加到专业词库
    alert(`已将"${error.originalText}"添加到专业词库`);
  };

  return (
    <div className="proofread-overlay" onClick={onClose}>
      <div className="proofread-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="proofread-header">
          <h3 className="proofread-title">智能核稿</h3>
          <button className="proofread-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#7d8696" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
        <div className="proofread-body">
          <div className="proofread-checkboxes">
            {filteredErrors.map((error) => (
              <label key={error.id} className="proofread-checkbox-item">
                <input
                  type="checkbox"
                  checked={selectedErrors.has(error.id)}
                  onChange={() => handleToggleError(error.id)}
                />
              </label>
            ))}
          </div>
          <div className="proofread-main">
            <select
              className="proofread-filter"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">全部类型</option>
              <option value="similar_sound">音/形相似错误</option>
              <option value="similar_shape">形相似错误</option>
              <option value="typo">常见错别字</option>
              <option value="grammar">语法错误</option>
              <option value="other">其他错误</option>
            </select>
            <div className="proofread-errors">
              {filteredErrors.length === 0 ? (
                <div className="proofread-empty">未检测到错误</div>
              ) : (
                filteredErrors.map((error) => (
                  <div key={error.id} className="proofread-error-item">
                    <div className="proofread-error-content">
                      <div className="proofread-error-row">
                        <span className="proofread-error-label">错词：</span>
                        <span className="proofread-error-value">{error.originalText}</span>
                      </div>
                      <div className="proofread-error-row">
                        <span className="proofread-error-label">修改建议：</span>
                        <span className="proofread-error-suggestion-text">
                          {error.originalText}建议替换为
                        </span>
                        <button
                          className="proofread-error-suggestion-link"
                          onClick={() => handleReplace(error.id)}
                        >
                          {error.suggestedText}
                        </button>
                      </div>
                      <div className="proofread-error-row">
                        <span className="proofread-error-label">错误原因：</span>
                        <span className="proofread-error-reason-tag">{error.errorReason}</span>
                      </div>
                    </div>
                    <div className="proofread-error-actions">
                      <button
                        className="proofread-action-icon add-icon"
                        onClick={() => handleAddToDictionary(error)}
                        title="添加专业词库"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 3V13M3 8H13" stroke="#7d8696" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </button>
                      <button
                        className="proofread-action-icon delete-icon"
                        onClick={() => onErrorRemove(error.id)}
                        title="删除"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M4 4L12 12M4 12L12 4" stroke="#f37130" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      </button>
                      <button
                        className="proofread-action-icon replace-icon"
                        onClick={() => handleReplace(error.id)}
                        title="替换正文"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M8 4L12 8L8 12M4 4L8 8L4 12" stroke="#004a86" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <div className="proofread-footer">
          <button className="proofread-footer-button secondary" onClick={handleBatchRemove}>
            批量移除
          </button>
          <button className="proofread-footer-button primary" onClick={handleReplaceAll}>
            全部替换
          </button>
        </div>
      </div>
    </div>
  );
};
