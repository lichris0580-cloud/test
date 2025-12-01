import React from 'react';
import { AttachmentIssue } from '../services/attachmentCheckService';
import './AttachmentCheckDialog.css';

interface AttachmentCheckDialogProps {
  issues: AttachmentIssue[];
  onIgnore: () => void;
  onCancel: () => void;
}

export const AttachmentCheckDialog: React.FC<AttachmentCheckDialogProps> = ({
  issues,
  onIgnore,
  onCancel
}) => {
  const getIssueIcon = (_type: AttachmentIssue['type']): React.ReactNode => {
    // 使用SVG图标，匹配图片中的橙色警告图标样式（三角形+感叹号）
    const WarningIcon = () => (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 2L2 18H18L10 2Z" fill="#ff6b35"/>
        <path d="M10 6.5V10.5" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round"/>
        <circle cx="10" cy="13" r="1" fill="#ffffff"/>
      </svg>
    );
    
    return <WarningIcon />;
  };

  return (
    <div className="attachment-check-overlay" onClick={(e) => {
      if (e.target === e.currentTarget) {
        onCancel();
      }
    }}>
      <div className="attachment-check-dialog">
        <div className="dialog-header">
          <h3 className="dialog-title">附件一致性检查</h3>
        </div>
        <div className="dialog-content">
          <div className="issues-list">
            {issues.map((issue, index) => (
              <div key={index} className="issue-item">
                <div className="issue-icon">{getIssueIcon(issue.type)}</div>
                <div className="issue-content">
                  <div className="issue-message">{issue.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="dialog-footer">
          <button className="dialog-button cancel" onClick={onCancel}>
            取消
          </button>
          <button className="dialog-button primary" onClick={onIgnore}>
            忽略并提交
          </button>
        </div>
      </div>
    </div>
  );
};

