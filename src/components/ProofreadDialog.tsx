import React, { useState, useEffect, useRef } from 'react';
import { ProofreadError } from '../types';
import { replaceError } from '../services/proofreadService';
import './ProofreadDialog.css';

interface ProofreadDialogProps {
  isOpen: boolean;
  content: string;
  errors: ProofreadError[];
  onClose: () => void;
  onContentChange: (newContent: string) => void;
  onErrorRemove: (errorId: string) => void;
}

export const ProofreadDialog: React.FC<ProofreadDialogProps> = ({
  isOpen,
  content,
  errors,
  onClose,
  onContentChange,
  onErrorRemove,
}) => {
  const [selectedErrors, setSelectedErrors] = useState<Set<string>>(new Set());
  const [filterType, setFilterType] = useState<string>('all');
  const [filteredErrors, setFilteredErrors] = useState<ProofreadError[]>(errors);
  // 存储每个错误项编辑后的建议文本
  const [editedSuggestions, setEditedSuggestions] = useState<Record<string, string>>({});
  // 当前正在编辑的错误项
  const [editingErrorId, setEditingErrorId] = useState<string | null>(null);
  // 编辑中的草稿（未点击“完成”不会生效）
  const [draftSuggestions, setDraftSuggestions] = useState<Record<string, string>>({});

  useEffect(() => {
    if (filterType === 'all') {
      setFilteredErrors(errors);
    } else {
      setFilteredErrors(errors.filter(e => e.errorType === filterType));
    }
  }, [errors, filterType]);

  // 初始化编辑建议文本
  useEffect(() => {
    const initialSuggestions: Record<string, string> = {};
    errors.forEach(error => {
      if (!editedSuggestions[error.id]) {
        initialSuggestions[error.id] = error.suggestedText;
      }
    });
    if (Object.keys(initialSuggestions).length > 0) {
      setEditedSuggestions(prev => ({ ...prev, ...initialSuggestions }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errors]);

  // 对话框关闭时，退出编辑态并清理草稿
  useEffect(() => {
    if (!isOpen) {
      setEditingErrorId(null);
      setDraftSuggestions({});
    }
  }, [isOpen]);

  const handleToggleError = (errorId: string) => {
    const newSelected = new Set(selectedErrors);
    if (newSelected.has(errorId)) {
      newSelected.delete(errorId);
    } else {
      newSelected.add(errorId);
    }
    setSelectedErrors(newSelected);
  };

  // 用于测量文本宽度的隐藏元素
  const measureRef = useRef<HTMLSpanElement | null>(null);

  const measureTextWidth = (text: string, inputElement: HTMLInputElement): number => {
    if (!measureRef.current) {
      const span = document.createElement('span');
      span.style.visibility = 'hidden';
      span.style.position = 'absolute';
      span.style.whiteSpace = 'pre';
      span.style.pointerEvents = 'none';
      document.body.appendChild(span);
      measureRef.current = span;
    }
    
    const span = measureRef.current;
    const style = window.getComputedStyle(inputElement);
    span.style.fontSize = style.fontSize;
    span.style.fontFamily = style.fontFamily;
    span.style.fontWeight = style.fontWeight;
    span.style.letterSpacing = style.letterSpacing;
    span.textContent = text || ' ';
    return Math.max(span.offsetWidth, 20);
  };

  const handleSuggestionChange = (errorId: string, newSuggestion: string, event: React.ChangeEvent<HTMLInputElement>) => {
    setDraftSuggestions(prev => ({
      ...prev,
      [errorId]: newSuggestion
    }));
    
    // 动态调整输入框宽度
    const input = event.target;
    const width = measureTextWidth(newSuggestion, input);
    input.style.width = `${width}px`;
  };

  const startEdit = (error: ProofreadError) => {
    setEditingErrorId(error.id);
    setDraftSuggestions(prev => ({
      ...prev,
      [error.id]: (editedSuggestions[error.id] ?? error.suggestedText) ?? ''
    }));
  };

  const commitEdit = (error: ProofreadError) => {
    const value = (draftSuggestions[error.id] ?? '').trim();
    const committed = value.length === 0 ? (error.suggestedText ?? '') : value;
    setEditedSuggestions(prev => ({ ...prev, [error.id]: committed }));
    setEditingErrorId(null);
    setDraftSuggestions(prev => {
      const next = { ...prev };
      delete next[error.id];
      return next;
    });
  };

  const cancelEdit = (errorId: string) => {
    setEditingErrorId(null);
    setDraftSuggestions(prev => {
      const next = { ...prev };
      delete next[errorId];
      return next;
    });
  };

  const getReplacementForError = (error: ProofreadError) => {
    if (editingErrorId === error.id) {
      const draft = (draftSuggestions[error.id] ?? '').trim();
      return draft.length > 0 ? draft : (editedSuggestions[error.id] ?? error.suggestedText);
    }
    return editedSuggestions[error.id] ?? error.suggestedText;
  };

  // 清理测量元素
  useEffect(() => {
    return () => {
      if (measureRef.current && measureRef.current.parentNode) {
        measureRef.current.parentNode.removeChild(measureRef.current);
      }
    };
  }, []);

  const handleReplace = (errorId: string) => {
    const error = errors.find(e => e.id === errorId);
    const customReplacement = error ? getReplacementForError(error) : editedSuggestions[errorId];
    const newContent = replaceError(content, errorId, errors, customReplacement);
    onContentChange(newContent);
    onErrorRemove(errorId);
    // 清理编辑状态
    setEditedSuggestions(prev => {
      const newState = { ...prev };
      delete newState[errorId];
      return newState;
    });
    setDraftSuggestions(prev => {
      const next = { ...prev };
      delete next[errorId];
      return next;
    });
    if (editingErrorId === errorId) {
      setEditingErrorId(null);
    }
  };

  const handleReplaceAll = () => {
    if (selectedErrors.size === 0) {
      alert('请先选择要替换的错误');
      return;
    }
    let result = content;
    // 从后往前替换，避免位置偏移
    const sortedErrors = errors
      .filter(e => selectedErrors.has(e.id))
      .sort((a, b) => b.position - a.position);

    sortedErrors.forEach(error => {
      const customReplacement = getReplacementForError(error);
      const before = result.substring(0, error.position);
      const after = result.substring(error.position + error.length);
      result = before + customReplacement + after;
    });

    onContentChange(result);
    selectedErrors.forEach(id => {
      onErrorRemove(id);
      // 清理编辑状态
      setEditedSuggestions(prev => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
      setDraftSuggestions(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    });
    setSelectedErrors(new Set());
    setEditingErrorId(null);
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
    <>
      {isOpen && <div className="proofread-overlay" onClick={onClose}></div>}
      <div className={`proofread-drawer ${isOpen ? 'open' : ''}`}>
        <div className="proofread-header">
          <h3 className="proofread-title">智能核稿</h3>
          <button className="proofread-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#7d8696" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
        <div className="proofread-content">
          <div className="proofread-filter-container">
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
          </div>
          <div className="proofread-errors">
            {filteredErrors.length === 0 ? (
              <div className="proofread-empty">未检测到错误</div>
            ) : (
              filteredErrors.map((error) => (
                <div key={error.id} className="proofread-error-item">
                  <label className="proofread-checkbox-item">
                    <input
                      type="checkbox"
                      checked={selectedErrors.has(error.id)}
                      onChange={() => handleToggleError(error.id)}
                    />
                  </label>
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
                      {editingErrorId === error.id ? (
                        <span className="proofread-suggestion-editing">
                          <input
                            type="text"
                            className="proofread-error-suggestion-input"
                            value={draftSuggestions[error.id] ?? ''}
                            onChange={(e) => handleSuggestionChange(error.id, e.target.value, e)}
                            onClick={(e) => e.stopPropagation()}
                            maxLength={50}
                            autoFocus
                            ref={(input) => {
                              if (input) {
                                const text = (draftSuggestions[error.id] ?? '') || ' ';
                                const width = measureTextWidth(text, input);
                                input.style.width = `${width}px`;
                              }
                            }}
                          />
                          <button
                            className="proofread-suggestion-icon-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitEdit(error);
                            }}
                            title="完成"
                            type="button"
                          >
                            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M16.667 5L7.5 14.167 3.333 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                          <button
                            className="proofread-suggestion-icon-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelEdit(error.id);
                            }}
                            title="取消"
                            type="button"
                          >
                            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        </span>
                      ) : (
                        <span
                          className="proofread-suggestion-display"
                          onClick={(e) => {
                            e.stopPropagation();
                            startEdit(error);
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              startEdit(error);
                            }
                          }}
                          title="点击编辑"
                        >
                          <span className="proofread-suggestion-blue">
                            {editedSuggestions[error.id] ?? error.suggestedText}
                          </span>
                          <button
                            className="proofread-suggestion-icon-button proofread-suggestion-edit-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEdit(error);
                            }}
                            title="编辑"
                            type="button"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M12 20h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                          </button>
                        </span>
                      )}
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
                      title="反馈专业词库意见"
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 3V13M3 8H13" stroke="#7d8696" strokeWidth="1.5" strokeLinecap="round"/>
                      </svg>
                    </button>
                    <button
                      className="proofread-action-icon delete-icon"
                      onClick={() => onErrorRemove(error.id)}
                      title="移除建议"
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
        <div className="proofread-footer">
          <button className="proofread-footer-button secondary" onClick={handleBatchRemove}>
            批量移除
          </button>
          <button className="proofread-footer-button primary" onClick={handleReplaceAll}>
            全部替换
          </button>
        </div>
      </div>
    </>
  );
};
