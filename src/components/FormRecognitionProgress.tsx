import React from 'react';
import './FormRecognitionProgress.css';

export type RecognitionStep = 'upload' | 'parse' | 'analyze' | 'complete' | 'timeout' | 'error';

interface FormRecognitionProgressProps {
  currentStep: RecognitionStep | null;
  isVisible: boolean;
  onCancel?: () => void;
  canCancel?: boolean; // 是否显示终止按钮（完成状态不显示）
  isFadingOut?: boolean; // 是否正在淡出
  lastActiveStep?: RecognitionStep | null; // 错误发生时的最后一个活跃步骤
}

const steps: Array<{ key: RecognitionStep; label: string }> = [
  { key: 'upload', label: '上传文件' },
  { key: 'parse', label: '解析文件' },
  { key: 'analyze', label: '大模型分析' },
  { key: 'complete', label: '表单识别完成' }
];

export const FormRecognitionProgress: React.FC<FormRecognitionProgressProps> = ({
  currentStep,
  isVisible,
  onCancel,
  canCancel = true,
  isFadingOut = false,
  lastActiveStep = null
}) => {
  if (!isVisible || !currentStep) {
    return null;
  }

  const getStepIndex = (step: RecognitionStep): number => {
    const index = steps.findIndex(s => s.key === step);
    // 如果找不到（比如 'complete'、'error'、'timeout'），返回 steps.length 表示所有步骤都完成
    return index === -1 ? steps.length : index;
  };

  const currentStepIndex = getStepIndex(currentStep);
  const isComplete = currentStep === 'complete';
  const isError = currentStep === 'error';
  const isTimeout = currentStep === 'timeout';
  const isFailed = isError || isTimeout;
  
  // 获取错误步骤索引（错误发生在当前步骤）
  // 当 currentStep === 'error' 或 'timeout' 时，getStepIndex 会返回 steps.length (4)
  // 我们需要使用 lastActiveStep 来确定错误发生在哪个步骤
  // 如果 lastActiveStep 为空，默认使用 'analyze'（index 2）
  const errorStepKey = isFailed ? (lastActiveStep || 'analyze') : null;
  const errorStepIndex = errorStepKey ? steps.findIndex(s => s.key === errorStepKey) : -1;

  return (
    <div className={`form-recognition-progress ${isFadingOut ? 'fading-out' : ''}`}>
      <div className={`progress-container ${isFailed ? 'error-state' : ''}`}>
        <div className="progress-header">
          <h3 className="progress-title">智能表单识别</h3>
          {canCancel && !isComplete && !isFailed && onCancel && (
            <button className="cancel-button" onClick={onCancel}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              终止识别
            </button>
          )}
          {isFailed && (
            <button className="cancel-button" onClick={onCancel || (() => {})}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              关闭
            </button>
          )}
        </div>
        <div className="progress-line">
          {steps.map((step, index) => {
            // 当完成时，所有步骤（包括最后一个）都应该显示为已完成
            // 当 currentStep === 'complete' 时，currentStepIndex = steps.length (4)
            // 所以 index < currentStepIndex 对于所有 index (0,1,2,3) 都是 true
            // 但为了确保最后一个节点也显示绿色，我们明确检查 isComplete
            const isCompleted = isComplete ? true : (index < currentStepIndex && !isFailed);
            const isCurrent = index === currentStepIndex && !isFailed && !isComplete && currentStepIndex < steps.length;
            const isPending = index > currentStepIndex && !isComplete && !isFailed;
            const isErrorStep = isFailed && index === errorStepIndex;

            return (
              <React.Fragment key={step.key}>
                <div className={`progress-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isPending ? 'pending' : ''} ${isErrorStep ? 'error' : ''}`}>
                  <div className="step-dot">
                    {isCompleted ? (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="8" cy="8" r="8" fill="#20C549"/>
                        <path d="M5 8L7 10L11 6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : isErrorStep ? (
                      isTimeout ? (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="8" fill="#ff7a00"/>
                          <path d="M8 5V8M8 11H8.01" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <circle cx="8" cy="8" r="8" fill="#ff4d4f"/>
                          <path d="M8 5V8M8 11H8.01" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                      )
                    ) : isCurrent ? (
                      <div className="step-spinner"></div>
                    ) : (
                      <div className="step-dot-empty"></div>
                    )}
                  </div>
                  <div className="step-label">
                    {step.label}
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className={`progress-connector ${(isCompleted || isComplete) ? 'completed' : ''} ${isErrorStep && index < errorStepIndex ? 'error' : ''}`}></div>
                )}
              </React.Fragment>
            );
          })}
        </div>
        {isFailed && (
          <div className="progress-error-message">
            {isTimeout
              ? '识别超时，请稍后重试'
              : errorStepKey === 'parse'
              ? '多模态服务暂不可用，请稍后再试'
              : errorStepKey === 'analyze'
              ? '大模型服务暂不可用，请稍后再试'
              : '识别失败，请稍后重试'}
          </div>
        )}
      </div>
    </div>
  );
};

