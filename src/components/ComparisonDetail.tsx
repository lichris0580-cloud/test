import React, { useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getComparisonDetails } from '../services/comparisonService';
import './ComparisonDetail.css';

interface DifferenceItem {
  id: string;
  type: 'added' | 'deleted' | 'modified';
  originalText: string;
  differenceText: string;
  position: number;
}

type TabType = 'all' | 'deleted' | 'added' | 'modified';

interface SimilarParagraph {
  id: string;
  paragraphIndex: number;
  differenceType: string; // 差异类型，如"疑似相似"、"高度相似"等
  originalText: string; // 原文段落
  comparisonText: string; // 比对文段落
  aiAnalysis: string; // AI分析内容
}

interface PlagiarismComparisonResult {
  fileName: string;
  similarityRate: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  aiAnalysis: {
    summary: string;
    fullAnalysis?: string;
    similarParagraphs: number;
    maxSimilarity: number;
    avgSimilarity: number;
    paragraphs: SimilarParagraph[];
  };
}

export const ComparisonDetail: React.FC = () => {
  const navigate = useNavigate();
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [comparisonFile, setComparisonFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [selectedDifference, setSelectedDifference] = useState<string | null>(null);
  const [differences, setDifferences] = useState<DifferenceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage] = useState(1);
  const totalPages = 6;
  const [comparisonMode, setComparisonMode] = useState<'file' | 'plagiarism'>('file');
  const [plagiarismResult, setPlagiarismResult] = useState<PlagiarismComparisonResult | null>(null);
  const [selectedParagraph, setSelectedParagraph] = useState<string | null>(null);

// 生成模拟的语义对比数据（会议通知公文场景）
  const generateMockPlagiarismData = (): PlagiarismComparisonResult => {
    const mockParagraphs: SimilarParagraph[] = [
      {
        id: 'para_1',
        paragraphIndex: 1,
        differenceType: '高度相似',
        originalText: '为深入学习贯彻党的二十大精神，全面落实党中央、国务院关于推进高质量发展的决策部署，经研究决定，定于2024年3月15日（星期五）上午9:00在市政府会议中心三楼会议室召开全市经济工作会议。',
        comparisonText: '为深入学习贯彻党的二十大精神，全面落实党中央、国务院关于推进高质量发展的决策部署，经研究决定，定于2024年3月15日（星期五）上午9:00在市政府会议中心三楼会议室召开全市经济工作会议。',
        aiAnalysis: '该段落与对比文档在会议背景、时间、地点等关键信息部分存在高度相似，表述几乎完全一致。建议审查是否属于合理引用，如为直接引用应标注来源。',
      },
      {
        id: 'para_2',
        paragraphIndex: 2,
        differenceType: '疑似相似',
        originalText: '一、会议内容。本次会议主要研究部署2024年全市经济工作重点任务，分析当前经济形势，讨论制定促进经济高质量发展的政策措施，听取各区县、各部门工作汇报，并就下一步工作进行安排部署。',
        comparisonText: '一、会议内容。本次会议主要研究部署2024年全市经济工作重点任务，分析当前经济形势，讨论制定促进经济高质量发展的政策措施，听取各区县、各部门工作汇报，并就下一步工作进行安排部署。',
        aiAnalysis: '会议内容部分的表述与对比文档高度一致，特别是"研究部署"、"分析形势"、"制定措施"等表述完全相同。此类表述属于标准化的会议通知用语，但建议在引用时适当改写或标注参考来源。',
      },
      {
        id: 'para_3',
        paragraphIndex: 3,
        differenceType: '部分相似',
        originalText: '二、参会人员。（一）市政府主要领导、分管领导；（二）各区县政府主要负责同志；（三）市直有关部门主要负责同志；（四）部分重点企业负责人。请各单位于3月10日前将参会人员名单报市政府办公室。',
        comparisonText: '二、参会人员。（一）市政府主要领导、分管领导；（二）各区县政府主要负责同志；（三）市直有关部门主要负责同志；（四）部分重点企业负责人。请各单位于3月10日前将参会人员名单报市政府办公室。',
        aiAnalysis: '参会人员部分的结构和表述与对比文档高度相似，特别是人员分类和报送要求完全一致。建议在保持准确性的基础上，适当调整表述方式。',
      },
      {
        id: 'para_4',
        paragraphIndex: 4,
        differenceType: '表述一致',
        originalText: '三、会议要求。（一）请各单位高度重视，认真准备会议材料，确保会议质量；（二）参会人员请提前15分钟到达会场，遵守会议纪律；（三）会议期间请将手机调至静音或关闭状态；（四）如有特殊情况不能参会，请提前向市政府办公室请假。',
        comparisonText: '三、会议要求。（一）请各单位高度重视，认真准备会议材料，确保会议质量；（二）参会人员请提前15分钟到达会场，遵守会议纪律；（三）会议期间请将手机调至静音或关闭状态；（四）如有特殊情况不能参会，请提前向市政府办公室请假。',
        aiAnalysis: '会议要求部分的表述与对比文档几乎完全一致，包括"高度重视"、"提前到达"、"调至静音"等用词完全相同。建议进行适当改写，避免过度相似。',
      },
      {
        id: 'para_5',
        paragraphIndex: 5,
        differenceType: '疑似相似',
        originalText: '四、其他事项。会议材料请于3月12日前报送至市政府办公室综合科，联系人：张某某，联系电话：010-12345678。会议当天将提供工作餐，如有特殊饮食需求，请提前告知。',
        comparisonText: '四、其他事项。会议材料请于3月12日前报送至市政府办公室综合科，联系人：张某某，联系电话：010-12345678。会议当天将提供工作餐，如有特殊饮食需求，请提前告知。',
        aiAnalysis: '其他事项部分的表述与对比文档高度相似，特别是联系方式、报送要求等表述完全一致。此类表述属于公文常用语，但建议适当调整句式结构。',
      },
      {
        id: 'para_6',
        paragraphIndex: 6,
        differenceType: '高度相似',
        originalText: '请各单位接此通知后，及时传达落实，认真做好参会准备工作。特此通知。',
        comparisonText: '请各单位接此通知后，及时传达落实，认真做好参会准备工作。特此通知。',
        aiAnalysis: '结尾部分的表述与对比文档完全一致，包括"接此通知后"、"及时传达落实"、"特此通知"等用词完全相同。建议进行改写，避免直接复制。',
      },
    ];

    return {
      fileName: '关于召开全市经济工作会议的通知.docx',
      similarityRate: 75.8,
      riskLevel: 'high',
      aiAnalysis: {
        summary: '该文档与对比文档存在 75.8% 的相似度。检测到 6 处相似段落，主要集中在会议背景、会议内容、参会人员、会议要求等部分。多处表述高度一致，建议进一步审查是否存在过度引用或未标注来源的情况。',
        similarParagraphs: 6,
        maxSimilarity: 95.2,
        avgSimilarity: 75.8,
        paragraphs: mockParagraphs,
      },
    };
  };

  // 从 sessionStorage 加载文件信息
  useEffect(() => {
    const loadFilesFromStorage = () => {
      try {
        const fileDataStr = sessionStorage.getItem('comparisonDetail');
        
        // 检查是否为语义对比模式
        if (fileDataStr) {
          const fileData = JSON.parse(fileDataStr);
          if (fileData.mode === 'plagiarism') {
            // 语义对比模式：直接使用模拟数据，不依赖真实文件
            console.log('语义对比模式：使用模拟数据');
            const mockData = generateMockPlagiarismData();
            setComparisonMode('plagiarism');
            setPlagiarismResult(mockData);
            
            // 创建模拟文件对象（会议通知公文场景）
            const mockOriginalFile = new File(['关于召开全市经济工作会议的通知'], '关于召开全市经济工作会议的通知.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
            const mockComparisonFile = new File(['关于召开全市经济工作会议的通知（参考）'], '关于召开全市经济工作会议的通知（参考）.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
            
            setOriginalFile(mockOriginalFile);
            setComparisonFile(mockComparisonFile);
            setIsLoading(false);
            return;
          }
        }
        
        // 传统对比模式：需要真实文件数据
        const originalBase64 = sessionStorage.getItem('originalFileContent');
        const comparisonBase64 = sessionStorage.getItem('comparisonFileContent');
        
        if (fileDataStr && originalBase64 && comparisonBase64) {
          const fileData = JSON.parse(fileDataStr);
          if (fileData.mode !== 'plagiarism') {
            // 传统对比模式
            setComparisonMode('file');
            const originalFileObj = base64ToFile(originalBase64, fileData.originalFileName, fileData.originalFileType);
            const comparisonFileObj = base64ToFile(comparisonBase64, fileData.comparisonFileName, fileData.comparisonFileType);
            setOriginalFile(originalFileObj);
            setComparisonFile(comparisonFileObj);
            return;
          }
        }
        
        // 如果没有数据，默认使用语义对比模拟数据
        console.log('未找到数据，使用语义对比模拟数据');
        const mockData = generateMockPlagiarismData();
        setComparisonMode('plagiarism');
        setPlagiarismResult(mockData);
        
        const mockOriginalFile = new File(['关于召开全市经济工作会议的通知'], '关于召开全市经济工作会议的通知.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        const mockComparisonFile = new File(['关于召开全市经济工作会议的通知（参考）'], '关于召开全市经济工作会议的通知（参考）.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        
        setOriginalFile(mockOriginalFile);
        setComparisonFile(mockComparisonFile);
        setIsLoading(false);
      } catch (error) {
        console.error('加载文件信息失败:', error);
        // 出错时也使用模拟数据
        const mockData = generateMockPlagiarismData();
        setComparisonMode('plagiarism');
        setPlagiarismResult(mockData);
        
        const mockOriginalFile = new File(['关于召开全市经济工作会议的通知'], '关于召开全市经济工作会议的通知.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        const mockComparisonFile = new File(['关于召开全市经济工作会议的通知（参考）'], '关于召开全市经济工作会议的通知（参考）.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        
        setOriginalFile(mockOriginalFile);
        setComparisonFile(mockComparisonFile);
        setIsLoading(false);
      }
    };
    
    loadFilesFromStorage();
  }, [navigate]);

  // 加载对比详情（仅传统对比模式需要）
  useEffect(() => {
    if (!originalFile || !comparisonFile || comparisonMode === 'plagiarism') {
      setIsLoading(false);
      return;
    }
    
    const loadDetails = async () => {
      setIsLoading(true);
      try {
        const details = await getComparisonDetails(originalFile, comparisonFile);
        setDifferences(details);
      } catch (error) {
        console.error('加载对比详情失败:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadDetails();
  }, [originalFile, comparisonFile, comparisonMode]);


  // 过滤差异项
  const filteredDifferences = React.useMemo(() => {
    if (activeTab === 'all') {
      return differences;
    }
    return differences.filter(diff => diff.type === activeTab);
  }, [differences, activeTab]);

  // 统计各类型数量
  const counts = React.useMemo(() => {
    return {
      all: differences.length,
      deleted: differences.filter(d => d.type === 'deleted').length,
      added: differences.filter(d => d.type === 'added').length,
      modified: differences.filter(d => d.type === 'modified').length
    };
  }, [differences]);

  const handleTabClick = useCallback((tab: TabType) => {
    setActiveTab(tab);
    setSelectedDifference(null);
  }, []);

  const handleDifferenceClick = useCallback((id: string) => {
    setSelectedDifference(id);
    // 滚动到对应的差异位置
    const element = document.getElementById(`diff-${id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, []);

  // 转义 HTML 特殊字符，避免破坏文档
  const escapeHtml = (s: string) => {
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '<br>');
  };

  const getTypeLabel = (type: string) => {
    const labels = { added: '新增', deleted: '删除', modified: '修改' };
    return labels[type as keyof typeof labels] || type;
  };

  const handleDownload = useCallback(() => {
    const title = comparisonMode === 'plagiarism' ? '语义对比结果' : '文件对比结果';
    const fileName = originalFile?.name || '原文';
    const comparisonFileName = comparisonFile?.name || '对比文档';
    const dateStr = new Date().toISOString().slice(0, 19).replace(/[-T:]/g, '').slice(0, 12); // YYYYMMDDHHmm
    const downloadFilename = `对比结果_${fileName.replace(/\.[^/.]+$/, '')}_${dateStr}.html`;

    let bodyContent: string;

    if (comparisonMode === 'plagiarism' && plagiarismResult) {
      const { similarityRate, riskLevel, aiAnalysis } = plagiarismResult;
      const riskLabel = { low: '低', medium: '中', high: '高', critical: '极高' }[riskLevel];
      bodyContent = `
        <div class="report-section">
          <h2>概览</h2>
          <p><strong>对比文档：</strong>${escapeHtml(comparisonFileName)}</p>
          <p><strong>相似度：</strong>${similarityRate.toFixed(1)}% &nbsp; <strong>风险等级：</strong>${riskLabel}</p>
          <p><strong>AI 总结：</strong><br>${escapeHtml(aiAnalysis.summary)}</p>
        </div>
        <div class="report-section">
          <h2>相似段落明细</h2>
          ${(aiAnalysis.paragraphs || []).map((para, i) => `
            <div class="diff-block">
              <div class="diff-head"><span class="num">${i + 1}.</span> ${escapeHtml(para.differenceType)}</div>
              <p><strong>原文：</strong>${escapeHtml(para.originalText)}</p>
              <p><strong>比对文：</strong>${escapeHtml(para.comparisonText)}</p>
              <p><strong>AI 分析：</strong>${escapeHtml(para.aiAnalysis)}</p>
            </div>
          `).join('')}
        </div>`;
    } else {
      bodyContent = `
        <div class="report-section">
          <h2>概览</h2>
          <p><strong>原文：</strong>${escapeHtml(fileName)}</p>
          <p><strong>对比文档：</strong>${escapeHtml(comparisonFileName)}</p>
          <p><strong>差异数量：</strong>${differences.length} 处（删除 ${counts.deleted} / 新增 ${counts.added} / 修改 ${counts.modified}）</p>
        </div>
        <div class="report-section">
          <h2>差异明细</h2>
          ${differences.map((diff, i) => `
            <div class="diff-block">
              <div class="diff-head"><span class="num">${i + 1}.</span> ${getTypeLabel(diff.type)}</div>
              <p><strong>原文：</strong>${escapeHtml(diff.originalText || '')}</p>
              <p><strong>差异：</strong>${escapeHtml(diff.differenceText || '')}</p>
            </div>
          `).join('')}
        </div>`;
    }

    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: "Microsoft YaHei", "SimSun", sans-serif; margin: 24px; color: #333; line-height: 1.6; max-width: 900px; }
    h1 { font-size: 20px; border-bottom: 2px solid #0069AC; padding-bottom: 8px; color: #004A86; }
    .report-section { margin-top: 24px; }
    .report-section h2 { font-size: 16px; color: #0069AC; margin-bottom: 12px; }
    .diff-block { margin: 16px 0; padding: 12px; background: #f8f9fa; border-left: 4px solid #0069AC; border-radius: 4px; }
    .diff-head { font-weight: bold; margin-bottom: 8px; color: #333; }
    .diff-head .num { color: #666; margin-right: 6px; }
    p { margin: 8px 0; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p><em>导出时间：${new Date().toLocaleString('zh-CN')}</em></p>
  ${bodyContent}
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFilename;
    a.click();
    URL.revokeObjectURL(url);
  }, [comparisonMode, plagiarismResult, originalFile, comparisonFile, differences, counts]);

  if (isLoading) {
    return (
      <div className="comparison-detail-container">
        <div className="loading-message">加载对比详情中...</div>
      </div>
    );
  }

  if (!originalFile || !comparisonFile) {
    return (
      <div className="comparison-detail-container">
        <div className="loading-message">加载文件信息中...</div>
      </div>
    );
  }

  // 如果是语义对比模式，显示语义对比详情（使用与传统对比相同的左右分栏布局）
  if (comparisonMode === 'plagiarism' && plagiarismResult) {
    return (
      <div className="comparison-detail-container">
        <div className="detail-layout">
          {/* 左侧：AI分析列表 */}
          <div className="detail-left-panel">
            <h2 className="detail-title">对比结果</h2>
            
            {/* AI 分析列表（参考传统对比的差异列表样式） */}
            <div className="differences-list">
              {plagiarismResult.aiAnalysis.paragraphs?.map((para, index) => {
                return (
                  <div
                    key={para.id}
                    id={`diff-item-${para.id}`}
                    className={`difference-item ${selectedParagraph === para.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedParagraph(para.id);
                      // 定位到对应的段落
                      const element = document.getElementById(`para-${para.id}`);
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        // 添加临时高亮效果
                        element.classList.add('highlighted');
                        setTimeout(() => {
                          element.classList.remove('highlighted');
                        }, 2000);
                      }
                    }}
                  >
                    <div className="difference-header">
                      <span className="difference-number">{index + 1}.</span>
                      <span className="difference-type">{para.differenceType}</span>
                    </div>
                    <div className="difference-content">
                      <div className="difference-line">
                        <span className="difference-label">原文:</span>
                        <span className="difference-text text-limited">{para.originalText}</span>
                      </div>
                      <div className="difference-line">
                        <span className="difference-label">比对文:</span>
                        <span className="difference-text text-limited">{para.comparisonText}</span>
                      </div>
                      <div className="difference-line">
                        <span className="difference-label">AI分析:</span>
                        <span className="difference-text">{para.aiAnalysis}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 下载按钮 */}
            <button className="download-button" onClick={handleDownload}>
              下载对比结果
            </button>
          </div>

          {/* 右侧：文档对比视图（参考传统对比的样式） */}
          <div className="detail-right-panel">
            <div className="document-comparison-view">
              <div className="comparison-documents">
                <div className="document-column original-column">
                  <div className="document-label">原文</div>
                  <div className="document-content">
                    {plagiarismResult.aiAnalysis.paragraphs?.map((para) => (
                      <div
                        key={`original-${para.id}`}
                        id={`para-${para.id}`}
                        className={`document-text ${selectedParagraph === para.id ? 'highlighted' : ''}`}
                      >
                        {selectedParagraph === para.id ? (
                          <span className="similarity-highlight">{para.originalText}</span>
                        ) : (
                          <span>{para.originalText}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="document-column comparison-column">
                  <div className="document-label">对比文档</div>
                  <div className="document-content">
                    {plagiarismResult.aiAnalysis.paragraphs?.map((para) => (
                      <div
                        key={`comparison-${para.id}`}
                        className={`document-text ${selectedParagraph === para.id ? 'highlighted' : ''}`}
                      >
                        {selectedParagraph === para.id ? (
                          <span className="similarity-highlight">{para.comparisonText}</span>
                        ) : (
                          <span>{para.comparisonText}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 传统文件对比模式（保持原有逻辑）
  return (
    <div className="comparison-detail-container">
      <div className="detail-layout">
        {/* 左侧：差异列表 */}
        <div className="detail-left-panel">
          <h2 className="detail-title">对比结果</h2>
          
          {/* 标签页 */}
          <div className="detail-tabs">
            <button
              className={`detail-tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => handleTabClick('all')}
            >
              全部({counts.all})
            </button>
            <button
              className={`detail-tab ${activeTab === 'deleted' ? 'active' : ''}`}
              onClick={() => handleTabClick('deleted')}
            >
              删除({counts.deleted})
            </button>
            <button
              className={`detail-tab ${activeTab === 'added' ? 'active' : ''}`}
              onClick={() => handleTabClick('added')}
            >
              新增({counts.added})
            </button>
            <button
              className={`detail-tab ${activeTab === 'modified' ? 'active' : ''}`}
              onClick={() => handleTabClick('modified')}
            >
              修改({counts.modified})
            </button>
          </div>

          {/* 差异列表 */}
          <div className="differences-list">
            {filteredDifferences.map((diff, index) => (
              <div
                key={diff.id}
                id={`diff-item-${diff.id}`}
                className={`difference-item ${selectedDifference === diff.id ? 'selected' : ''}`}
                onClick={() => handleDifferenceClick(diff.id)}
              >
                <div className="difference-header">
                  <span className="difference-number">{index + 1}.</span>
                  <span className="difference-type">{getTypeLabel(diff.type)}</span>
                </div>
                <div className="difference-content">
                  <div className="difference-line">
                    <span className="difference-label">原文:</span>
                    <span className="difference-text">{diff.originalText || '""'}</span>
                  </div>
                  <div className="difference-line">
                    <span className="difference-label">差异:</span>
                    <span className="difference-text">{diff.differenceText || '""'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 下载按钮 */}
          <button className="download-button" onClick={handleDownload}>
            下载对比结果
          </button>
        </div>

        {/* 右侧：文档对比视图 */}
        <div className="detail-right-panel">
          <div className="document-comparison-view">
            {/* 原文和对比文档并排显示 */}
            <div className="comparison-documents">
              <div className="document-column original-column">
                <div className="document-label">原文</div>
                <div className="document-content">
                  {filteredDifferences.map((diff) => (
                    <div
                      key={diff.id}
                      id={`diff-${diff.id}`}
                      className={`document-text ${selectedDifference === diff.id ? 'highlighted' : ''}`}
                    >
                      {diff.type === 'deleted' || diff.type === 'modified' ? (
                        <span className="diff-highlight deleted">{diff.originalText}</span>
                      ) : (
                        <span>{diff.originalText || '部储备不足。某经济开发区调研显示,熟悉数字经济、人工智能 领域的干部仅占班子成员总数的17%。'}</span>
                      )}
                    </div>
                  ))}
                  {/* 示例内容 */}
                  <div className="document-text">
                    (二)基层党建发展不均衡
                  </div>
                  <div className="document-text">
                    城乡结合部党组织建设相对滞后,某区流动党员参学率仅为 61.3%。非公企业党组织覆盖率虽达89%,但组织生活质量参差不 齐,15%的党组织存在<span className="diff-highlight modified">"重形式轻实效"</span>现象。
                  </div>
                  <div className="document-text">
                    三、2026年度工作计划
                  </div>
                  <div className="document-text">
                    (一)实施"铸魂赋能"工程
                  </div>
                  <div className="document-text">
                    1.深化理论武装...
                  </div>
                  <div className="document-text">
                    2.提升专业素养...
                  </div>
                  <div className="document-text">
                    (二)完善干部选育管用机制
                  </div>
                  <div className="document-text">
                    1.优化选拔标准...
                  </div>
                </div>
              </div>

              <div className="document-column comparison-column">
                <div className="document-label">对比文档</div>
                <div className="document-content">
                  {filteredDifferences.map((diff) => (
                    <div
                      key={diff.id}
                      className={`document-text ${selectedDifference === diff.id ? 'highlighted' : ''}`}
                    >
                      {diff.type === 'added' || diff.type === 'modified' ? (
                        <>
                          {diff.type === 'modified' && diff.originalText && (
                            <span className="diff-highlight modified">型干部</span>
                          )}
                          <span className="diff-highlight added">{diff.differenceText || '97%。-3-'}</span>
                        </>
                      ) : (
                        <span>{diff.originalText || '型干部储备不足。某经济开发区调研显示,熟悉数字经济、人工 智能领域的干部仅占班子成员总数的97%。'}</span>
                      )}
                    </div>
                  ))}
                  {/* 示例内容 */}
                  <div className="document-text">
                    <span className="section-marker">2</span>
                    (二)基层党建发展不均衡
                  </div>
                  <div className="document-text">
                    城乡结合部党组织建设相对滞后,某区流动党员参学率仅为 61.3%。非公企业党组织覆盖率虽达89%,但组织生活质量参差不 齐,15%的党组织存在<span className="diff-highlight modified">"重形式轻实效"</span>现象。
                  </div>
                  <div className="document-text">
                    三、2026年度工作计划
                  </div>
                  <div className="document-text">
                    (一)实施"铸魂赋能"工程
                  </div>
                  <div className="document-text">
                    1.深化理论武装...
                  </div>
                  <div className="document-text">
                    2.提升专业素养...
                  </div>
                  <div className="document-text">
                    (二)完善干部选育管用机制
                  </div>
                  <div className="document-text">
                    1.优化选拔标准...<span className="diff-highlight added">双评价机制</span>
                  </div>
                </div>
              </div>
            </div>


            {/* 底部信息 */}
            <div className="document-footer">
              <div className="pagination">
                {currentPage} / {totalPages}
              </div>
              <div className="file-names">
                <div className="file-name-item">
                  原始文档:{originalFile.name}
                </div>
                <div className="file-name-item">
                  比对文档:{comparisonFile.name}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 将 base64 转换回 File 对象
function base64ToFile(base64: string, fileName: string, fileType: string): File {
  const arr = base64.split(',');
  const mime = arr[0].match(/:(.*?);/)?.[1] || fileType;
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], fileName, { type: mime });
}

