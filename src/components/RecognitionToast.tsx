import React from 'react';
import './RecognitionToast.css';

interface RecognitionToastProps {
  isProcessing: boolean;
  pasteDetected: boolean;
  fillableFieldsCount: number;
  isDetectingLanguage?: boolean;
  languageMessage?: string | null;
}

export const RecognitionToast: React.FC<RecognitionToastProps> = ({
  isProcessing,
  pasteDetected,
  fillableFieldsCount,
  isDetectingLanguage = false,
  languageMessage = null
}) => {
  // 语言检测提示（优先级最高，但只在检测中时显示）
  const showLanguageDetecting = isDetectingLanguage;
  const showLanguageMessage = languageMessage && !isDetectingLanguage;
  
  // 字段识别提示（在语言检测完成后显示）
  const showFieldRecognition = pasteDetected && (isProcessing || (!isProcessing && fillableFieldsCount > 0));

  // 如果没有任何提示，不显示
  if (!showLanguageDetecting && !showLanguageMessage && !showFieldRecognition) {
    return null;
  }

  return (
    <>
      {/* 语言检测提示 */}
      {showLanguageDetecting && (
        <div className="recognition-toast" style={{ top: '5%' }}>
          <div className="toast-content toast-unified">
            <div className="circular-icon loading">
              <span className="toast-spinner"></span>
            </div>
            <span>分析语种中...</span>
          </div>
        </div>
      )}
      
      {/* 语言检测结果提示 */}
      {showLanguageMessage && (
        <div className="recognition-toast" style={{ top: '5%' }}>
          <div className="toast-content toast-unified">
            <div className="circular-icon info">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 18.333a8.333 8.333 0 1 0 0-16.666 8.333 8.333 0 0 0 0 16.666z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                <path d="M10 13.333V10M10 6.667h.008" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
            <span>{languageMessage}</span>
          </div>
        </div>
      )}
      
      {/* 字段识别提示 */}
      {showFieldRecognition && !showLanguageDetecting && (
        <div className="recognition-toast" style={{ top: showLanguageMessage ? '12%' : '5%' }}>
          {isProcessing && pasteDetected && (
            <div className="toast-content toast-unified">
              <div className="circular-icon loading">
                <span className="toast-spinner"></span>
              </div>
              <span>正在识别文本中的字段信息...</span>
            </div>
          )}
          {pasteDetected && !isProcessing && fillableFieldsCount > 0 && (
            <div className="toast-content toast-unified">
              <div className="circular-icon info">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 18.333a8.333 8.333 0 1 0 0-16.666 8.333 8.333 0 0 0 0 16.666z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
                  <path d="M10 13.333V10M10 6.667h.008" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <span>识别成功，已自动填充</span>
            </div>
          )}
        </div>
      )}
    </>
  );
};

