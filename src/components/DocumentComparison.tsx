import React, { useState, useRef, useCallback } from 'react';
import './DocumentComparison.css';

// 定义类型
interface ComparisonResult {
  fileName: string;
  differenceRate: number;
  details?: string;
}

interface ComparisonFile {
  id: string;
  name: string;
  size: number;
  file: File;
}

// 定义对比函数
async function compareDocuments(
  _originalFile: File,
  comparisonFiles: File[],
  _ignorePunctuation: boolean = false
): Promise<ComparisonResult[]> {
  // 模拟对比延迟
  await new Promise(resolve => setTimeout(resolve, 2000));

  const results: ComparisonResult[] = [];

  // 依次对比每个文件
  for (let i = 0; i < comparisonFiles.length; i++) {
    const comparisonFile = comparisonFiles[i];
    
    // 模拟每个文件的对比延迟
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    // 计算差异率（模拟）
    const differenceRate = Math.random() * 100;

    results.push({
      fileName: comparisonFile.name,
      differenceRate,
    });
  }

  return results;
}

export const DocumentComparison: React.FC = () => {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [comparisonFiles, setComparisonFiles] = useState<ComparisonFile[]>([]);
  const [isDraggingOriginal, setIsDraggingOriginal] = useState(false);
  const [isDraggingComparison, setIsDraggingComparison] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [ignorePunctuation, setIgnorePunctuation] = useState(false);
  
  const originalInputRef = useRef<HTMLInputElement>(null);
  const comparisonInputRef = useRef<HTMLInputElement>(null);
  const infoIconRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const [showTooltip, setShowTooltip] = useState(false);

  // 验证文件类型
  const isValidFileType = useCallback((fileName: string): boolean => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    const allowedExtensions = ['doc', 'docx', 'pdf', 'ofd'];
    return extension ? allowedExtensions.includes(extension) : false;
  }, []);

  // 处理原始文档上传
  const handleOriginalFileSelect = useCallback((file: File) => {
    if (!isValidFileType(file.name)) {
      alert('只支持上传 Word (.doc, .docx)、PDF (.pdf) 和 OFD (.ofd) 格式的文件');
      return;
    }
    setOriginalFile(file);
  }, [isValidFileType]);

  const handleOriginalClick = useCallback(() => {
    originalInputRef.current?.click();
  }, []);

  const handleOriginalInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleOriginalFileSelect(file);
    }
  }, [handleOriginalFileSelect]);

  // 处理对比文档上传
  const handleComparisonFilesSelect = useCallback((files: FileList | null) => {
    if (files) {
      const validFiles: File[] = [];
      const invalidFiles: string[] = [];
      
      Array.from(files).forEach(file => {
        if (isValidFileType(file.name)) {
          validFiles.push(file);
        } else {
          invalidFiles.push(file.name);
        }
      });
      
      if (invalidFiles.length > 0) {
        alert(`以下文件格式不支持，已跳过：\n${invalidFiles.join('\n')}\n\n只支持 Word (.doc, .docx)、PDF (.pdf) 和 OFD (.ofd) 格式的文件`);
      }
      
      if (validFiles.length > 0) {
        const newFiles: ComparisonFile[] = validFiles.map(file => ({
          id: `comparison_${Date.now()}_${Math.random()}`,
          name: file.name,
          size: file.size,
          file
        }));
        setComparisonFiles(prev => [...prev, ...newFiles]);
      }
    }
  }, [isValidFileType]);

  const handleComparisonClick = useCallback(() => {
    comparisonInputRef.current?.click();
  }, []);

  const handleComparisonInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleComparisonFilesSelect(e.target.files);
  }, [handleComparisonFilesSelect]);

  // 拖拽处理
  const handleOriginalDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOriginal(true);
  }, []);

  const handleOriginalDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOriginal(false);
  }, []);

  const handleOriginalDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOriginal(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleOriginalFileSelect(file);
    }
  }, [handleOriginalFileSelect]);

  const handleComparisonDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingComparison(true);
  }, []);

  const handleComparisonDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingComparison(false);
  }, []);

  const handleComparisonDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingComparison(false);
    handleComparisonFilesSelect(e.dataTransfer.files);
  }, [handleComparisonFilesSelect]);

  // 移除对比文件
  const handleRemoveComparisonFile = useCallback((id: string) => {
    setComparisonFiles(prev => prev.filter(f => f.id !== id));
  }, []);

  // 开始对比
  const handleStartComparison = useCallback(async () => {
    if (!originalFile) {
      alert('请先上传原始文档');
      return;
    }
    if (comparisonFiles.length === 0) {
      alert('请至少上传一份对比文档');
      return;
    }

    setIsComparing(true);
    setResults([]);

    try {
      const comparisonResults = await compareDocuments(
        originalFile,
        comparisonFiles.map(f => f.file),
        ignorePunctuation
      );
      setResults(comparisonResults);
    } catch (error) {
      console.error('对比失败:', error);
      alert('对比失败，请重试');
    } finally {
      setIsComparing(false);
    }
  }, [originalFile, comparisonFiles, ignorePunctuation]);

  // 格式化文件大小
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  // 根据文件扩展名获取图标
  const getFileIcon = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    
    if (extension === 'pdf') {
      // PDF图标 - 红色背景
      return (
        <svg className="file-icon file-icon-pdf" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" fill="#DC143C" stroke="#DC143C" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14 2V8H20" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <text x="12" y="16" fontSize="8" fill="white" fontWeight="bold" textAnchor="middle">PDF</text>
        </svg>
      );
    } else if (extension === 'doc' || extension === 'docx') {
      // Word图标 - 蓝色背景
      return (
        <svg className="file-icon file-icon-word" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" fill="#2B579A" stroke="#2B579A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14 2V8H20" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <text x="12" y="16" fontSize="7" fill="white" fontWeight="bold" textAnchor="middle">W</text>
        </svg>
      );
    } else if (extension === 'ofd') {
      // OFD图标 - 绿色背景
      return (
        <svg className="file-icon file-icon-ofd" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" fill="#52C41A" stroke="#52C41A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14 2V8H20" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <text x="12" y="16" fontSize="7" fill="white" fontWeight="bold" textAnchor="middle">OFD</text>
        </svg>
      );
    } else {
      // 默认文件图标
      return (
        <svg className="file-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M14 2V8H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      );
    }
  };

  const hasResults = results.length > 0;

  return (
    <div className="document-comparison-container">
      <h1 className="comparison-title">文档比对</h1>
      
      <div className={`comparison-layout ${hasResults ? 'three-columns' : 'two-columns'}`}>
        {/* 左侧：原始文档上传区域 */}
        <div className="comparison-left-panel">
          <div className="comparison-panel-header">
            <h2 className="comparison-panel-title">原始文档</h2>
          </div>
          <div className="comparison-content">
            <div className="upload-panel">
                <input
                  ref={originalInputRef}
                  type="file"
                  accept=".docx,.doc,.pdf,.ofd"
                  onChange={handleOriginalInputChange}
                  style={{ display: 'none' }}
                />
                {originalFile ? (
                  <div className="upload-files-list">
                    <div className="upload-file-item">
                      {getFileIcon(originalFile.name)}
                      <div className="file-info">
                        <div className="file-name">{originalFile.name}</div>
                        <div className="file-size">{formatFileSize(originalFile.size)}</div>
                      </div>
                      <button
                        className="remove-file-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOriginalFile(null);
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ) : (
                <div
                  className={`upload-zone-item ${isDraggingOriginal ? 'dragging' : ''}`}
                  onDragOver={handleOriginalDragOver}
                  onDragLeave={handleOriginalDragLeave}
                  onDrop={handleOriginalDrop}
                  onClick={handleOriginalClick}
                >
                  <svg className="upload-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M17 8L12 3L7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <div className="upload-text">点击或拖拽上传原始文档</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 中间/右侧：比对文档上传区域（两栏时在右侧，三栏时在中间） */}
        {!hasResults ? (
          <div className="comparison-right-panel">
            <div className="comparison-panel-header">
              <h2 className="comparison-panel-title">比对文档</h2>
            </div>
            <div className="comparison-content">
              <div className="upload-panel">
                <input
                  ref={comparisonInputRef}
                  type="file"
                  accept=".docx,.doc,.pdf,.txt"
                  multiple
                  onChange={handleComparisonInputChange}
                  style={{ display: 'none' }}
                />
                {comparisonFiles.length > 0 ? (
                  <div className="upload-files-list">
                    {comparisonFiles.map((file, index) => (
                      <div key={file.id} className="upload-file-item">
                        <div className="file-number">{index + 1}</div>
                        {getFileIcon(file.name)}
                        <div className="file-info">
                          <div className="file-name">{file.name}</div>
                          <div className="file-size">{formatFileSize(file.size)}</div>
                        </div>
                        <button
                          className="remove-file-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveComparisonFile(file.id);
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div
                      className="upload-zone-item add-more-zone"
                      onClick={handleComparisonClick}
                    >
                      <svg className="add-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span>继续添加文件</span>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`upload-zone-item ${isDraggingComparison ? 'dragging' : ''}`}
                    onDragOver={handleComparisonDragOver}
                    onDragLeave={handleComparisonDragLeave}
                    onDrop={handleComparisonDrop}
                    onClick={handleComparisonClick}
                  >
                    <svg className="upload-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M17 8L12 3L7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <div className="upload-text">点击或拖拽上传比对文档</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 中间：比对文档上传区域（三栏时） */}
            <div className="comparison-middle-panel">
              <div className="comparison-panel-header">
                <h2 className="comparison-panel-title">比对文档</h2>
              </div>
              <div className="comparison-content">
                <div className="upload-panel">
                  <input
                    ref={comparisonInputRef}
                    type="file"
                    accept=".docx,.doc,.pdf,.ofd"
                    multiple
                    onChange={handleComparisonInputChange}
                    style={{ display: 'none' }}
                  />
                  {comparisonFiles.length > 0 ? (
                    <div className="upload-files-list">
                      {comparisonFiles.map((file, index) => (
                        <div key={file.id} className="upload-file-item">
                          <div className="file-number">{index + 1}</div>
                          {getFileIcon(file.name)}
                          <div className="file-info">
                            <div className="file-name">{file.name}</div>
                            <div className="file-size">{formatFileSize(file.size)}</div>
                          </div>
                          <button
                            className="remove-file-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveComparisonFile(file.id);
                            }}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                      <div
                        className="upload-zone-item add-more-zone"
                        onClick={handleComparisonClick}
                      >
                        <svg className="add-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span>继续添加文件</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`upload-zone-item ${isDraggingComparison ? 'dragging' : ''}`}
                      onDragOver={handleComparisonDragOver}
                      onDragLeave={handleComparisonDragLeave}
                      onDrop={handleComparisonDrop}
                      onClick={handleComparisonClick}
                    >
                      <svg className="upload-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M17 8L12 3L7 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <div className="upload-text">点击或拖拽上传比对文档</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 右侧：对比结果列表 */}
            <div className="comparison-right-panel">
              <div className="comparison-results">
                <div className="results-header">
                  <h2 className="results-title">对比结果</h2>
                  <div 
                    className="results-header-info"
                    ref={infoIconRef}
                    onMouseEnter={() => {
                      if (infoIconRef.current) {
                        const rect = infoIconRef.current.getBoundingClientRect();
                        setTooltipPosition({
                          top: rect.top - 8,
                          left: rect.left + rect.width / 2
                        });
                        setShowTooltip(true);
                      }
                    }}
                    onMouseLeave={() => setShowTooltip(false)}
                  >
                    <svg className="info-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                      <path d="M12 16V12M12 8H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    </svg>
                    {showTooltip && (
                      <div 
                        className="info-tooltip"
                        ref={tooltipRef}
                        style={{
                          top: `${tooltipPosition.top}px`,
                          left: `${tooltipPosition.left}px`
                        }}
                      >
                        点击卡片查看该对比记录具体差异
                      </div>
                    )}
                  </div>
                </div>
                <div className="results-content">
                  <div className="results-list">
                    {results.map((result, index) => {
                      const comparisonFile = comparisonFiles.find(f => f.name === result.fileName)?.file;
                      return (
                        <div
                          key={index}
                          className="result-item clickable"
                          onClick={async () => {
                            if (originalFile && comparisonFile) {
                              try {
                                // 将文件信息存储到 sessionStorage
                                const fileData = {
                                  originalFileName: originalFile.name,
                                  originalFileSize: originalFile.size,
                                  originalFileType: originalFile.type,
                                  comparisonFileName: comparisonFile.name,
                                  comparisonFileSize: comparisonFile.size,
                                  comparisonFileType: comparisonFile.type,
                                  differenceRate: result.differenceRate
                                };
                                sessionStorage.setItem('comparisonDetail', JSON.stringify(fileData));
                                
                                // 存储文件内容（转换为 base64）
                                const [originalBase64, comparisonBase64] = await Promise.all([
                                  fileToBase64(originalFile),
                                  fileToBase64(comparisonFile)
                                ]);
                                
                                sessionStorage.setItem('originalFileContent', originalBase64);
                                sessionStorage.setItem('comparisonFileContent', comparisonBase64);
                                
                                // 在新标签页中打开详情页面
                                const currentUrl = window.location.href.split('#')[0];
                                window.open(currentUrl + '#/comparison/detail', '_blank');
                              } catch (error) {
                                console.error('文件处理失败:', error);
                                alert('文件处理失败，请重试');
                              }
                            }
                          }}
                        >
                          <div className="result-number">{index + 1}</div>
                          <div className="result-file-name">{result.fileName}</div>
                          <div className="result-difference-rate">
                            <span className="rate-label">差异率:</span>
                            <span className={`rate-value ${result.differenceRate < 10 ? 'low' : result.differenceRate < 30 ? 'medium' : 'high'}`}>
                              {result.differenceRate.toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* 比对规则设置和按钮 - 在两个面板之间居中（始终显示） */}
        <div className="comparison-center-controls">
          {/* 比对规则设置 */}
          <div className="comparison-settings">
            <span className="settings-label">比对规则设置:</span>
            <label className="settings-checkbox">
              <input
                type="checkbox"
                checked={ignorePunctuation}
                onChange={(e) => setIgnorePunctuation(e.target.checked)}
              />
              <span>忽略标点符号</span>
              <svg className="info-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                <path d="M12 16V12M12 8H12.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </label>
          </div>

          {/* 开始对比按钮 */}
          <div className="comparison-actions">
            <button
              className="start-comparison-btn"
              onClick={handleStartComparison}
              disabled={!originalFile || comparisonFiles.length === 0 || isComparing}
            >
              {isComparing ? (
                <>
                  <svg className="comparing-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="31.416" strokeDashoffset="31.416" opacity="0.3"/>
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="31.416" strokeDashoffset="23.562" transform="rotate(-90 12 12)"/>
                  </svg>
                  <span>对比中...</span>
                </>
              ) : (
                '开始对比差异'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 将文件转换为 base64
function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
