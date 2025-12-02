import React, { useState, useEffect } from 'react';
import { TaskSuggestion } from '../types';
import './TaskSupervisionDialog.css';

interface TaskSupervisionDialogProps {
  isOpen: boolean;
  task: TaskSuggestion | null;
  onClose: () => void;
  onSubmit?: (formData: TaskSupervisionFormData) => void;
  onSaveDraft?: (formData: TaskSupervisionFormData) => void;
}

export interface TaskSupervisionFormData {
  title: string;
  taskContent: string;
  startTime: string;
  completionTime: string;
  taskType: string;
  taskId: string;
  taskSourceType: 'meeting' | 'leader';
  taskSourceDescription: string;
  documentNumber: string;
}

export const TaskSupervisionDialog: React.FC<TaskSupervisionDialogProps> = ({
  isOpen,
  task,
  onClose,
  onSubmit,
  onSaveDraft
}) => {
  const [formData, setFormData] = useState<TaskSupervisionFormData>({
    title: '',
    taskContent: '',
    startTime: '',
    completionTime: '',
    taskType: '集团公文流程',
    taskId: '系统自动生成',
    taskSourceType: 'meeting',
    taskSourceDescription: '公文管理系统',
    documentNumber: ''
  });

  // 当任务数据变化时，自动填充表单
  useEffect(() => {
    if (task && isOpen) {
      setFormData(prev => ({
        ...prev,
        title: task.taskTitle || '',
        taskContent: task.taskContent || '',
        documentNumber: task.documentNumber || ''
      }));
    }
  }, [task, isOpen]);

  // 设置默认日期（今天和15天后）
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      const completionDate = new Date(today);
      completionDate.setDate(today.getDate() + 15);

      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      setFormData(prev => ({
        ...prev,
        startTime: prev.startTime || formatDate(today),
        completionTime: prev.completionTime || formatDate(completionDate)
      }));
    }
  }, [isOpen]);

  const handleChange = (field: keyof TaskSupervisionFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = () => {
    if (!formData.title.trim() || !formData.taskContent.trim()) {
      alert('请填写必填字段');
      return;
    }
    if (onSubmit) {
      onSubmit(formData);
    }
    onClose();
  };

  const handleSaveDraft = () => {
    if (onSaveDraft) {
      onSaveDraft(formData);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="task-supervision-overlay" onClick={onClose}>
      <div className="task-supervision-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h3 className="dialog-title">任务督办</h3>
          <button className="dialog-close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <div className="dialog-content">
          <div className="task-form">
            <div className="form-row-single">
              <div className="form-field">
                <label className="form-label required">标题</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                  placeholder="请输入标题"
                />
              </div>
            </div>

            <div className="form-row-single">
              <div className="form-field">
                <label className="form-label required">任务内容</label>
                <textarea
                  className="form-textarea"
                  value={formData.taskContent}
                  onChange={(e) => handleChange('taskContent', e.target.value)}
                  placeholder="请输入任务内容"
                  rows={4}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="form-label required">开始时间</label>
                <div className="date-input-wrapper">
                  <svg className="calendar-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 4H13C13.5523 4 14 4.44772 14 5V13C14 13.5523 13.5523 14 13 14H3C2.44772 14 2 13.5523 2 13V5C2 4.44772 2.44772 4 3 4Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M2 7H14M5 2V4M11 2V4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <input
                    type="date"
                    className="form-input date-input"
                    value={formData.startTime}
                    onChange={(e) => handleChange('startTime', e.target.value)}
                  />
                  <svg className="dropdown-icon" width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
              <div className="form-field">
                <label className="form-label required">完成时间</label>
                <div className="date-input-wrapper">
                  <input
                    type="date"
                    className="form-input date-input"
                    value={formData.completionTime}
                    onChange={(e) => handleChange('completionTime', e.target.value)}
                  />
                  <svg className="dropdown-icon" width="12" height="12" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label className="form-label required">任务类型</label>
                <select
                  className="form-select"
                  value={formData.taskType}
                  onChange={(e) => handleChange('taskType', e.target.value)}
                >
                  <option value="集团公文流程">集团公文流程</option>
                  <option value="会议纪要流程">会议纪要流程</option>
                  <option value="其他流程">其他流程</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label required">任务编号</label>
                <select
                  className="form-select"
                  value={formData.taskId}
                  onChange={(e) => handleChange('taskId', e.target.value)}
                >
                  <option value="系统自动生成">系统自动生成</option>
                </select>
              </div>
            </div>

            <div className="form-row-single">
              <div className="form-field">
                <label className="form-label">任务来源类型</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="taskSourceType"
                      value="meeting"
                      checked={formData.taskSourceType === 'meeting'}
                      onChange={(e) => handleChange('taskSourceType', e.target.value)}
                    />
                    <span>会议纪要</span>
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="taskSourceType"
                      value="leader"
                      checked={formData.taskSourceType === 'leader'}
                      onChange={(e) => handleChange('taskSourceType', e.target.value)}
                    />
                    <span>领导批示意见</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="form-row-single">
              <div className="form-field">
                <label className="form-label required">任务来源描述</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.taskSourceDescription}
                  onChange={(e) => handleChange('taskSourceDescription', e.target.value)}
                  placeholder="请输入任务来源描述"
                />
              </div>
            </div>

            <div className="form-row-single">
              <div className="form-field">
                <label className="form-label">文件/纪要编号</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.documentNumber}
                  onChange={(e) => handleChange('documentNumber', e.target.value)}
                  placeholder="请输入文件/纪要编号"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="dialog-footer">
          <button className="dialog-button save-draft-button" onClick={handleSaveDraft}>
            保存草稿
          </button>
          <button className="dialog-button submit-button" onClick={handleSubmit}>
            提交
          </button>
        </div>
      </div>
    </div>
  );
};

