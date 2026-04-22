import React, { useState, useRef, useCallback } from 'react';
import './DocumentComparison.css';

// 定义类型
type ComparisonMode = 'file' | 'plagiarism' | string; // string 用于未来扩展

interface ComparisonResult {
  fileName: string;
  differenceRate: number;
  details?: string;
}

interface SimilarParagraph {
  id: string;
  paragraphIndex: number; // 段落序号
  differenceType: string; // 差异类型，如"疑似相似"、"高度相似"等
  originalText: string; // 原文段落
  comparisonText: string; // 比对文段落
  aiAnalysis: string; // AI分析内容
}

interface PlagiarismComparisonResult {
  fileName: string;
  similarityRate: number; // 重复率 0-100
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  aiAnalysis: {
    summary: string;
    fullAnalysis?: string;
    similarParagraphs: number;
    maxSimilarity: number;
    avgSimilarity: number;
    paragraphs: SimilarParagraph[]; // 相似段落列表
  };
}

// 专题配置（可扩展）
interface TopicConfig {
  id: string;
  name: string;
  description?: string;
}

const TOPIC_CONFIGS: TopicConfig[] = [
  { id: 'plagiarism', name: '语义对比', description: '检测文档语义相似度和相似内容' },
  // 未来可以添加更多专题，例如：
  // { id: 'format', name: '格式检查', description: '检查文档格式规范性' },
  // { id: 'compliance', name: '合规检查', description: '检查内容合规性' },
  // { id: 'terminology', name: '术语一致性', description: '检查术语使用一致性' },
];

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

// 语义对比函数
async function comparePlagiarismDocuments(
  _originalFile: File,
  comparisonFiles: File[]
): Promise<PlagiarismComparisonResult[]> {
  // 模拟对比延迟
  await new Promise(resolve => setTimeout(resolve, 2000));

  const results: PlagiarismComparisonResult[] = [];

  // 依次对比每个文件
  for (let i = 0; i < comparisonFiles.length; i++) {
    const comparisonFile = comparisonFiles[i];
    
    // 模拟每个文件的对比延迟
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));

    // 计算重复率（模拟）
    const similarityRate = Math.random() * 100;
    
    // 确定风险等级
    let riskLevel: 'low' | 'medium' | 'high' | 'critical';
    if (similarityRate < 30) {
      riskLevel = 'low';
    } else if (similarityRate < 60) {
      riskLevel = 'medium';
    } else if (similarityRate < 80) {
      riskLevel = 'high';
    } else {
      riskLevel = 'critical';
    }

    // 模拟 AI 分析
    const similarParagraphs = Math.floor(Math.random() * 20) + 5;
    const maxSimilarity = similarityRate + Math.random() * 20;
    const avgSimilarity = similarityRate + (Math.random() * 10 - 5);

    // 生成 AI 分析摘要
    const aiSummary = `该文档与对比文档存在 ${similarityRate.toFixed(1)}% 的相似度。检测到 ${similarParagraphs} 处相似段落，主要集中在文档的前半部分。${riskLevel === 'high' || riskLevel === 'critical' ? '建议进一步审查相关段落。' : '相似度在可接受范围内。'}`;

    // 生成相似段落列表（模拟）
    const paragraphs: SimilarParagraph[] = [];
    const differenceTypes = ['疑似相似', '高度相似', '部分相似', '表述一致'];
    const originalTexts = [
      '该段落与对比文档存在较高的相似度，主要涉及政策解读和实施方案的表述。具体内容包括对相关政策的详细说明和具体操作步骤，以及实施过程中需要注意的关键环节。',
      '主要相似内容集中在政策解读部分，建议审查是否存在过度引用。该段落在表述方式和用词选择上与对比文档高度一致，需要进一步核实。',
      '涉及关键政策条款的解读部分存在明显相似。实施方案的具体步骤描述与对比文档几乎一致，建议检查是否属于合理引用范围。',
      '政策背景介绍部分存在大量相似表述。结论部分的总结性语言与对比文档高度重合，建议进行改写以避免抄袭风险。',
      '该段落与对比文档在政策解读部分存在明显相似，建议审查是否存在过度引用或未标注来源的情况。',
      '表述方式和用词选择高度一致，可能存在直接复制或改写的情况，需要进一步核实。',
    ];
    const comparisonTexts = [
      '该段落与原始文档存在较高的相似度，主要涉及政策解读和实施方案的表述。具体内容包括对相关政策的详细说明和具体操作步骤，以及实施过程中需要注意的关键环节。',
      '主要相似内容集中在政策解读部分，建议审查是否存在过度引用。该段落在表述方式和用词选择上与原始文档高度一致，需要进一步核实。',
      '涉及关键政策条款的解读部分存在明显相似。实施方案的具体步骤描述与原始文档几乎一致，建议检查是否属于合理引用范围。',
      '政策背景介绍部分存在大量相似表述。结论部分的总结性语言与原始文档高度重合，建议进行改写以避免抄袭风险。',
      '该段落与原始文档在政策解读部分存在明显相似，建议审查是否存在过度引用或未标注来源的情况。',
      '表述方式和用词选择高度一致，可能存在直接复制或改写的情况，需要进一步核实。',
    ];
    const aiAnalyses = [
      '该段落与对比文档在政策解读部分存在明显相似，建议审查是否存在过度引用或未标注来源的情况。',
      '表述方式和用词选择高度一致，可能存在直接复制或改写的情况，需要进一步核实。',
      '关键政策条款的解读部分与对比文档几乎一致，建议标注引用来源或进行改写。',
      '实施方案的具体步骤描述存在明显相似，建议检查是否属于合理引用范围。',
      '政策背景介绍部分的相似度较高，建议审查是否需要标注参考来源。',
      '结论部分的总结性语言与对比文档高度重合，建议进行改写以避免抄袭风险。',
    ];
    
    for (let i = 0; i < Math.min(similarParagraphs, 10); i++) {
      paragraphs.push({
        id: `para_${i}`,
        paragraphIndex: i + 1,
        differenceType: differenceTypes[i % differenceTypes.length],
        originalText: originalTexts[i % originalTexts.length],
        comparisonText: comparisonTexts[i % comparisonTexts.length],
        aiAnalysis: aiAnalyses[i % aiAnalyses.length],
      });
    }

    results.push({
      fileName: comparisonFile.name,
      similarityRate,
      riskLevel,
      aiAnalysis: {
        summary: aiSummary,
        similarParagraphs,
        maxSimilarity: Math.min(maxSimilarity, 100),
        avgSimilarity: Math.max(0, Math.min(avgSimilarity, 100)),
        paragraphs,
      },
    });
  }

  return results;
}

export const DocumentComparison: React.FC = () => {
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('file');
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [comparisonFiles, setComparisonFiles] = useState<ComparisonFile[]>([]);
  const [isDraggingOriginal, setIsDraggingOriginal] = useState(false);
  const [isDraggingComparison, setIsDraggingComparison] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [results, setResults] = useState<ComparisonResult[]>([]);
  const [plagiarismResults, setPlagiarismResults] = useState<PlagiarismComparisonResult[]>([]);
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
    setPlagiarismResults([]);

    try {
      if (comparisonMode === 'file') {
        // 传统文件对比
        const comparisonResults = await compareDocuments(
          originalFile,
          comparisonFiles.map(f => f.file),
          ignorePunctuation
        );
        setResults(comparisonResults);
      } else if (comparisonMode === 'plagiarism') {
        // 语义对比
        const plagiarismResults = await comparePlagiarismDocuments(
          originalFile,
          comparisonFiles.map(f => f.file)
        );
        setPlagiarismResults(plagiarismResults);
      }
      // 未来可以在这里添加其他专题的处理逻辑
    } catch (error) {
      console.error('对比失败:', error);
      alert('对比失败，请重试');
    } finally {
      setIsComparing(false);
    }
  }, [originalFile, comparisonFiles, ignorePunctuation, comparisonMode]);

  // 切换对比模式
  const handleModeChange = useCallback((mode: ComparisonMode) => {
    setComparisonMode(mode);
    setResults([]);
    setPlagiarismResults([]);
  }, []);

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

  const hasResults = results.length > 0 || plagiarismResults.length > 0;

  return (
    <div className="document-comparison-container">
      <div className="comparison-header">
        <h1 className="comparison-title">文档比对</h1>
        <div className="comparison-tabs">
          <button
            className={`comparison-tab ${comparisonMode === 'file' ? 'active' : ''}`}
            onClick={() => handleModeChange('file')}
          >
            文件对比
          </button>
          {TOPIC_CONFIGS.map((topic) => (
            <button
              key={topic.id}
              className={`comparison-tab ${comparisonMode === topic.id ? 'active' : ''}`}
              onClick={() => handleModeChange(topic.id)}
              title={topic.description}
            >
              {topic.name}
            </button>
          ))}
        </div>
      </div>
      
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
                  <h2 className="results-title">
                    {comparisonMode === 'file' ? '对比结果' : '查重结果'}
                  </h2>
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
                    {comparisonMode === 'file' ? (
                      // 传统文件对比结果
                      results.map((result, index) => {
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
                                    differenceRate: result.differenceRate,
                                    mode: 'file'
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
                      })
                    ) : (
                      // 语义对比结果
                      plagiarismResults.map((result, index) => {
                        const riskLevelClass = `risk-${result.riskLevel}`;
                        return (
                          <div
                            key={index}
                            className={`result-item topic-result-item ${riskLevelClass} clickable`}
                            onClick={() => {
                              // 语义对比模式：直接跳转到详情页，使用模拟数据
                              try {
                                // 只存储模式标识，不存储真实文件数据
                                const fileData = {
                                  mode: 'plagiarism'
                                };
                                sessionStorage.setItem('comparisonDetail', JSON.stringify(fileData));
                                
                                // 在新标签页中打开详情页面
                                const currentUrl = window.location.href.split('#')[0];
                                window.open(currentUrl + '#/comparison/detail', '_blank');
                              } catch (error) {
                                console.error('跳转失败:', error);
                                alert('跳转失败，请重试');
                              }
                            }}
                          >
                            <div className="result-number">{index + 1}</div>
                            <div className="result-file-name">{result.fileName}</div>
                            <div className="result-similarity-rate">
                              <span className="rate-label">重复率:</span>
                              <span className={`rate-value ${riskLevelClass}`}>
                                {result.similarityRate.toFixed(2)}%
                              </span>
                            </div>
                            <div className="ai-analysis-card">
                              <div className="ai-analysis-header">
                                <svg className="ai-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                  <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                  <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                                <span className="ai-analysis-title">AI 分析摘要</span>
                              </div>
                              <div className="ai-analysis-summary">
                                {result.aiAnalysis.summary}
                              </div>
                              <div className="ai-analysis-stats">
                                <span>相似段落: {result.aiAnalysis.similarParagraphs} 处</span>
                                <span>最高相似度: {result.aiAnalysis.maxSimilarity.toFixed(1)}%</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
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
