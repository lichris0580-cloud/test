import React, { useState } from 'react';
import './PasswordDialog.css';

interface PasswordDialogProps {
  onSuccess: () => void;
}

export const PasswordDialog: React.FC<PasswordDialogProps> = ({ onSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 默认密码，可以后续配置
  const DEFAULT_PASSWORD = 'CGN2025';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }

    setIsSubmitting(true);

    // 模拟验证延迟
    setTimeout(() => {
      if (password === DEFAULT_PASSWORD) {
        // 保存验证状态到 localStorage（24小时有效）
        const expiryTime = Date.now() + 24 * 60 * 60 * 1000; // 24小时后过期
        localStorage.setItem('passwordVerified', 'true');
        localStorage.setItem('passwordExpiry', expiryTime.toString());
        onSuccess();
      } else {
        setError('密码错误，请重新输入');
        setPassword('');
        setIsSubmitting(false);
      }
    }, 300);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit(e as any);
    }
  };

  return (
    <div className="password-dialog-overlay">
      <div className="password-dialog">
        <div className="password-dialog-header">
          <h3 className="password-dialog-title">请输入访问密码</h3>
        </div>
        <form className="password-dialog-content" onSubmit={handleSubmit}>
          <div className="password-input-group">
            <label className="password-label">密码</label>
            <input
              type="password"
              className={`password-input ${error ? 'error' : ''}`}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              onKeyDown={handleKeyDown}
              placeholder="请输入密码"
              autoFocus
              disabled={isSubmitting}
            />
            {error && <div className="password-error">{error}</div>}
          </div>
          <div className="password-dialog-footer">
            <button
              type="submit"
              className="password-button primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? '验证中...' : '确定'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

