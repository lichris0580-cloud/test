import React, { useMemo, useState } from 'react';
import './PersonalSettings.css';

type SettingsTabId =
  | 'agentAuth'
  | 'profile'
  | 'mailProxy'
  | 'formDisplay'
  | 'privateGroups'
  | 'mockUser'
  | 'ai';
type ReceiveFormFillMode = 'quality' | 'speed';
type FormDisplayMode = 'formOnly' | 'split' | 'docOnly';

const STORAGE_KEY_AI_RECEIVE_FILL_MODE = 'settings.ai.receiveFormFillMode';
const STORAGE_KEY_UI_FORM_DISPLAY_MODE = 'settings.ui.formDisplayMode';

export const PersonalSettings: React.FC = () => {
  const tabs = useMemo(
    () => [
      { id: 'agentAuth' as const, label: '代理授权' },
      { id: 'profile' as const, label: '个人画像' },
      { id: 'mailProxy' as const, label: '邮件代理设置' },
      { id: 'formDisplay' as const, label: '表单显示设置' },
      { id: 'privateGroups' as const, label: '私有群组' },
      { id: 'mockUser' as const, label: '模拟用户' },
      { id: 'ai' as const, label: 'AI功能配置' },
    ],
    []
  );
  const [activeTab, setActiveTab] = useState<SettingsTabId>('formDisplay');

  const [receiveFormFillMode, setReceiveFormFillMode] = useState<ReceiveFormFillMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_AI_RECEIVE_FILL_MODE);
    return saved === 'speed' || saved === 'quality' ? saved : 'quality';
  });

  const [formDisplayMode, setFormDisplayMode] = useState<FormDisplayMode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_UI_FORM_DISPLAY_MODE);
    return saved === 'formOnly' || saved === 'split' || saved === 'docOnly' ? saved : 'formOnly';
  });
  const [saveTip, setSaveTip] = useState<string>('');

  const save = () => {
    localStorage.setItem(STORAGE_KEY_AI_RECEIVE_FILL_MODE, receiveFormFillMode);
    localStorage.setItem(STORAGE_KEY_UI_FORM_DISPLAY_MODE, formDisplayMode);
    setSaveTip('已保存');
    window.setTimeout(() => setSaveTip(''), 2500);
  };

  return (
    <div className="personal-settings-container">
      <div className="personal-settings-header">
        <div className="personal-settings-tabs">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              className={`personal-settings-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="personal-settings-content">
        {activeTab === 'formDisplay' && (
          <>
            <div className="settings-section-title">显示模式设置</div>

            <div className="settings-card">
              <div className="settings-card-title">表单显示设置</div>
              <div className="settings-card-desc">选择一种布局显示方式。</div>

              <div className="settings-option-grid three">
                <button
                  type="button"
                  className={`settings-option ${formDisplayMode === 'formOnly' ? 'selected' : ''}`}
                  onClick={() => setFormDisplayMode('formOnly')}
                >
                  <div className="settings-option-icon">▥</div>
                  <div className="settings-option-label">表单全屏</div>
                </button>

                <button
                  type="button"
                  className={`settings-option ${formDisplayMode === 'split' ? 'selected' : ''}`}
                  onClick={() => setFormDisplayMode('split')}
                >
                  <div className="settings-option-icon">▦</div>
                  <div className="settings-option-label">左右分屏</div>
                </button>

                <button
                  type="button"
                  className={`settings-option ${formDisplayMode === 'docOnly' ? 'selected' : ''}`}
                  onClick={() => setFormDisplayMode('docOnly')}
                >
                  <div className="settings-option-icon">▧</div>
                  <div className="settings-option-label">正文全屏</div>
                </button>
              </div>

              <div className="settings-actions">
                <button type="button" className="settings-save-button" onClick={save}>
                  保存
                </button>
                {saveTip && <span className="settings-save-tip">{saveTip}</span>}
              </div>
            </div>
          </>
        )}

        {activeTab === 'ai' && (
          <>
            <div className="settings-card">
              <div className="settings-card-title">收文表单智能填写</div>
              <div className="settings-card-desc">选择“效果优先”或“速度优先”。默认：效果优先。</div>

              <div className="settings-option-grid">
                <button
                  type="button"
                  className={`settings-option ${receiveFormFillMode === 'quality' ? 'selected' : ''}`}
                  onClick={() => setReceiveFormFillMode('quality')}
                >
                  <div className="settings-option-icon">
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                      <rect x="4" y="4" width="16" height="16" rx="2" ry="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <path
                        d="M9 12.5l2-2.5 1.5 2 2.5-3.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="settings-option-label">效果优先</div>
                </button>

                <button
                  type="button"
                  className={`settings-option ${receiveFormFillMode === 'speed' ? 'selected' : ''}`}
                  onClick={() => setReceiveFormFillMode('speed')}
                >
                  <div className="settings-option-icon">
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                      <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
                      <path
                        d="M12 8v4l2.5 1.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M16.5 6.5L18 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <div className="settings-option-label">速度优先</div>
                </button>
              </div>

              <div className="settings-help">
                <div className="settings-help-title">说明</div>
                <ul className="settings-help-list">
                  <li>
                    <strong>效果优先</strong>：采用 qwen 多模态模型，对上传文件的<strong>所有页面</strong>做扫描解析，识别更全面但耗时略长。
                  </li>
                  <li>
                    <strong>速度优先</strong>：同样采用 qwen 多模态模型，但仅解析<strong>部分关键页面</strong>（首页 + 盖章页 + 盖章前一页），在 PDF 页数大于 10 页时速度提升更明显。
                  </li>
                </ul>
              </div>

              <div className="settings-actions">
                <button type="button" className="settings-save-button" onClick={save}>
                  保存
                </button>
                {saveTip && <span className="settings-save-tip">{saveTip}</span>}
              </div>
            </div>
          </>
        )}

        {activeTab !== 'ai' && activeTab !== 'formDisplay' && (
          <>
            <div className="settings-section-title">设置</div>
            <div className="settings-card">
              <div className="settings-card-title">功能建设中</div>
              <div className="settings-card-desc">该模块待完善，后续按需补充具体配置项。</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
