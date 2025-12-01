import React, { useState, useCallback, useEffect } from 'react';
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

export const ComparisonDetail: React.FC = () => {
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [comparisonFile, setComparisonFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [selectedDifference, setSelectedDifference] = useState<string | null>(null);
  const [differences, setDifferences] = useState<DifferenceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = 6;

  // 从 sessionStorage 加载文件信息
  useEffect(() => {
    const loadFilesFromStorage = () => {
      try {
        const fileDataStr = sessionStorage.getItem('comparisonDetail');
        const originalBase64 = sessionStorage.getItem('originalFileContent');
        const comparisonBase64 = sessionStorage.getItem('comparisonFileContent');
        
        if (fileDataStr && originalBase64 && comparisonBase64) {
          const fileData = JSON.parse(fileDataStr);
          
          // 将 base64 转换回 File 对象
          const originalFileObj = base64ToFile(originalBase64, fileData.originalFileName, fileData.originalFileType);
          const comparisonFileObj = base64ToFile(comparisonBase64, fileData.comparisonFileName, fileData.comparisonFileType);
          
          setOriginalFile(originalFileObj);
          setComparisonFile(comparisonFileObj);
        } else {
          // 如果没有数据，返回对比页面
          const currentUrl = new URL(window.location.href);
          const basePath = '/OA';
          currentUrl.pathname = basePath + '/comparison';
          window.location.href = currentUrl.toString();
        }
      } catch (error) {
        console.error('加载文件信息失败:', error);
        const currentUrl = new URL(window.location.href);
        const basePath = '/OA';
        currentUrl.pathname = basePath + '/comparison';
        window.location.href = currentUrl.toString();
      }
    };
    
    loadFilesFromStorage();
  }, []);

  // 加载对比详情
  useEffect(() => {
    if (!originalFile || !comparisonFile) {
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
  }, [originalFile, comparisonFile]);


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

  const handleDownload = useCallback(() => {
    // 实现下载对比结果功能
    alert('下载对比结果功能待实现');
  }, []);

  const getTypeLabel = (type: string) => {
    const labels = {
      added: '新增',
      deleted: '删除',
      modified: '修改'
    };
    return labels[type as keyof typeof labels] || type;
  };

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

            {/* 连接线 */}
            {selectedDifference && (
              <svg className="connection-lines" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 1 }}>
                <line
                  x1="25%"
                  y1="50%"
                  x2="75%"
                  y2="50%"
                  stroke="#ff9800"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                />
              </svg>
            )}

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

