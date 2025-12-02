import React, { useState } from 'react';
import './KeywordSearchDialog.css';

interface KeywordSearchDialogProps {
  isOpen: boolean;
  initialKeyword?: string;
  onClose: () => void;
}

interface SearchResult {
  id: string;
  title: string;
  processName: string;
  initiator: string;
  initiationTime: string;
}

export const KeywordSearchDialog: React.FC<KeywordSearchDialogProps> = ({
  isOpen,
  initialKeyword = '',
  onClose
}) => {
  const [keyword, setKeyword] = useState<string>(initialKeyword);
  const [startDate, setStartDate] = useState<string>('2022-11-30');
  const [endDate, setEndDate] = useState<string>('2022-12-30');
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);

  // 模拟搜索结果
  const mockResults: SearchResult[] = Array.from({ length: 7 }, (_, i) => ({
    id: `result_${i}`,
    title: 'XXXX纪要',
    processName: '数科公司发文流程',
    initiator: '[P646000] XXX',
    initiationTime: '2024-06-18 10:00:00'
  }));

  const totalResults = 68; // 模拟总数
  const totalPages = Math.ceil(totalResults / pageSize);

  // 当 initialKeyword 变化时，更新输入框
  React.useEffect(() => {
    if (isOpen && initialKeyword) {
      setKeyword(initialKeyword);
    }
  }, [isOpen, initialKeyword]);

  const handleToggleRow = (id: string) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedRows.size === mockResults.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(mockResults.map(r => r.id)));
    }
  };

  const handleSearch = () => {
    // 执行搜索逻辑
    console.log('搜索关键词:', keyword, startDate, endDate);
    setCurrentPage(1);
  };

  if (!isOpen) return null;

  return (
    <div className="keyword-search-overlay" onClick={onClose}>
      <div className="keyword-search-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="keyword-search-header">
          <h3 className="keyword-search-title">关键词搜索</h3>
          <button className="keyword-search-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="#999" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className="keyword-search-body">
          <div className="search-filters">
            <div className="filter-item">
              <label className="filter-label">关键词：</label>
              <input
                type="text"
                className="filter-input"
                placeholder="请输入标题关键字"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <div className="filter-item">
              <label className="filter-label">时间：</label>
              <div className="date-range-container">
                <input
                  type="date"
                  className="date-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                <span className="date-separator">至</span>
                <input
                  type="date"
                  className="date-input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <button className="search-button" onClick={handleSearch}>
              查询
            </button>
          </div>

          <div className="search-results">
            <table className="results-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={selectedRows.size === mockResults.length && mockResults.length > 0}
                      onChange={handleSelectAll}
                    />
                  </th>
                  <th>标题</th>
                  <th>流程名称</th>
                  <th>发起人</th>
                  <th>发起时间</th>
                </tr>
              </thead>
              <tbody>
                {mockResults.map((result) => (
                  <tr key={result.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedRows.has(result.id)}
                        onChange={() => handleToggleRow(result.id)}
                      />
                    </td>
                    <td>{result.title}</td>
                    <td>{result.processName}</td>
                    <td>{result.initiator}</td>
                    <td>{result.initiationTime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="search-pagination">
            <div className="pagination-left">
              <span className="total-count">共{totalResults}条</span>
              <select
                className="page-size-select"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                <option value={10}>10/页</option>
                <option value={20}>20/页</option>
                <option value={50}>50/页</option>
                <option value={100}>100/页</option>
              </select>
            </div>
            <div className="pagination-center">
              <button
                className="pagination-button"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <div className="page-numbers">
                {currentPage > 2 && (
                  <>
                    <button
                      className="page-number"
                      onClick={() => setCurrentPage(1)}
                    >
                      1
                    </button>
                    {currentPage > 3 && <span className="page-ellipsis">...</span>}
                  </>
                )}
                {Array.from({ length: Math.min(3, totalPages) }, (_, i) => {
                  let pageNum;
                  if (currentPage <= 2) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 1) {
                    pageNum = totalPages - 2 + i;
                  } else {
                    pageNum = currentPage - 1 + i;
                  }
                  if (pageNum > totalPages) return null;
                  return (
                    <button
                      key={pageNum}
                      className={`page-number ${currentPage === pageNum ? 'active' : ''}`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                {currentPage < totalPages - 1 && (
                  <>
                    {currentPage < totalPages - 2 && <span className="page-ellipsis">...</span>}
                    <button
                      className="page-number"
                      onClick={() => setCurrentPage(totalPages)}
                    >
                      {totalPages}
                    </button>
                  </>
                )}
              </div>
              <button
                className="pagination-button"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
              <div className="goto-page">
                <span>前往</span>
                <input
                  type="number"
                  className="goto-input"
                  min={1}
                  max={totalPages}
                  value={currentPage}
                  onChange={(e) => {
                    const page = Number(e.target.value);
                    if (page >= 1 && page <= totalPages) {
                      setCurrentPage(page);
                    }
                  }}
                />
                <span>页</span>
              </div>
            </div>
          </div>
        </div>

        <div className="keyword-search-footer">
          <button className="cancel-button" onClick={onClose}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
};


