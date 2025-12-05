import React, { useState, useRef } from 'react';
import { UploadedFile } from '../types';
import './SealFileInfoGroup.css';

interface SealFileInfoGroupProps {
  sealFiles?: UploadedFile[];
  referenceFiles?: UploadedFile[];
  onSealFilesChange?: (files: UploadedFile[]) => void;
  onReferenceFilesChange?: (files: UploadedFile[]) => void;
}

export const SealFileInfoGroup: React.FC<SealFileInfoGroupProps> = ({
  sealFiles = [],
  referenceFiles = [],
  onSealFilesChange,
  onReferenceFilesChange
}) => {
  const [activeTab, setActiveTab] = useState<'seal' | 'reference'>('seal');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const compareInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newFiles: UploadedFile[] = files.map(file => ({
      id: `${activeTab}_${Date.now()}_${Math.random()}`,
      name: file.name,
      size: file.size,
      type: file.name.split('.').pop() || '',
      uploadTime: new Date()
    }));

    if (activeTab === 'seal' && onSealFilesChange) {
      onSealFilesChange([...sealFiles, ...newFiles]);
    } else if (activeTab === 'reference' && onReferenceFilesChange) {
      onReferenceFilesChange([...referenceFiles, ...newFiles]);
    }

    // 清空input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteFile = (fileId: string) => {
    if (activeTab === 'seal' && onSealFilesChange) {
      onSealFilesChange(sealFiles.filter(f => f.id !== fileId));
    } else if (activeTab === 'reference' && onReferenceFilesChange) {
      onReferenceFilesChange(referenceFiles.filter(f => f.id !== fileId));
    }
  };

  const handleMoveFile = (fileId: string, direction: 'up' | 'down') => {
    const files = activeTab === 'seal' ? sealFiles : referenceFiles;
    const setFiles = activeTab === 'seal' ? onSealFilesChange : onReferenceFilesChange;
    
    if (!setFiles) return;

    const index = files.findIndex(f => f.id === fileId);
    if (index === -1) return;

    const newFiles = [...files];
    if (direction === 'up' && index > 0) {
      [newFiles[index - 1], newFiles[index]] = [newFiles[index], newFiles[index - 1]];
    } else if (direction === 'down' && index < newFiles.length - 1) {
      [newFiles[index], newFiles[index + 1]] = [newFiles[index + 1], newFiles[index]];
    }

    setFiles(newFiles);
  };

  const handleRenameFile = (fileId: string) => {
    // 重命名文件名称的逻辑
    const files = activeTab === 'seal' ? sealFiles : referenceFiles;
    const file = files.find(f => f.id === fileId);
    if (!file) return;

    const newName = prompt('请输入新的文件名称:', file.name);
    if (newName && newName.trim()) {
      const setFiles = activeTab === 'seal' ? onSealFilesChange : onReferenceFilesChange;
      if (setFiles) {
        const updatedFiles = files.map(f => 
          f.id === fileId ? { ...f, name: newName.trim() } : f
        );
        setFiles(updatedFiles);
      }
    }
  };

  const handleDownloadFile = (fileId: string) => {
    // 下载文件逻辑
    const files = activeTab === 'seal' ? sealFiles : referenceFiles;
    const file = files.find(f => f.id === fileId);
    if (!file) return;

    console.log('下载文件:', file);
    // 这里可以实现实际的下载逻辑
    alert(`准备下载文件: ${file.name}`);
  };

  // 将文件转换为base64（与DocumentComparison保持一致）
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // 从UploadedFile创建模拟的File对象（用于对比）
  const createFileFromUploadedFile = (uploadedFile: UploadedFile): File => {
    // 创建一个包含文件名的模拟文件内容
    const content = `文件名: ${uploadedFile.name}\n文件大小: ${uploadedFile.size} bytes\n文件类型: ${uploadedFile.type}`;
    const blob = new Blob([content], { type: `application/${uploadedFile.type}` });
    return new File([blob], uploadedFile.name, { type: `application/${uploadedFile.type}` });
  };

  // 处理对比文件上传
  const handleCompareFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const compareFile = files[0];
    const currentFiles = activeTab === 'seal' ? sealFiles : referenceFiles;
    
    if (currentFiles.length === 0) {
      alert('请先上传用印文件或参考文件');
      if (compareInputRef.current) {
        compareInputRef.current.value = '';
      }
      return;
    }

    // 使用第一个文件作为原始文件
    const originalUploadedFile = currentFiles[0];
    const originalFile = createFileFromUploadedFile(originalUploadedFile);
    
    try {
      // 将文件转换为base64
      const [originalBase64, comparisonBase64] = await Promise.all([
        fileToBase64(originalFile),
        fileToBase64(compareFile)
      ]);

      // 保存到sessionStorage
      const fileData = {
        originalFileName: originalUploadedFile.name,
        originalFileType: originalUploadedFile.type,
        comparisonFileName: compareFile.name,
        comparisonFileType: compareFile.name.split('.').pop() || ''
      };

      sessionStorage.setItem('comparisonDetail', JSON.stringify(fileData));
      sessionStorage.setItem('originalFileContent', originalBase64);
      sessionStorage.setItem('comparisonFileContent', comparisonBase64);

      // 打开新标签页
      const currentUrl = window.location.href.split('#')[0];
      window.open(currentUrl + '#/comparison/detail', '_blank');
    } catch (error) {
      console.error('文件处理失败:', error);
      alert('文件处理失败，请重试');
    }

    // 清空input
    if (compareInputRef.current) {
      compareInputRef.current.value = '';
    }
  };

  const handleCompareClick = () => {
    // 触发文件选择
    compareInputRef.current?.click();
  };

  const handleBatchDownload = () => {
    const files = activeTab === 'seal' ? sealFiles : referenceFiles;
    if (files.length === 0) {
      alert('没有可下载的文件');
      return;
    }
    // 批量下载逻辑
    console.log('批量下载文件:', files);
    alert(`准备下载 ${files.length} 个文件`);
  };

  const currentFiles = activeTab === 'seal' ? sealFiles : referenceFiles;

  return (
    <div className="seal-file-info-group">
      <div className="seal-file-info-tabs">
        <button
          className={`seal-file-info-tab ${activeTab === 'seal' ? 'active' : ''}`}
          onClick={() => setActiveTab('seal')}
        >
          用印文件
          {sealFiles.length > 0 && <span className="tab-count">{sealFiles.length}</span>}
        </button>
        <button
          className={`seal-file-info-tab ${activeTab === 'reference' ? 'active' : ''}`}
          onClick={() => setActiveTab('reference')}
        >
          参考文件
          {referenceFiles.length > 0 && <span className="tab-count">{referenceFiles.length}</span>}
        </button>
      </div>
      <div className="seal-file-info-content">
        {currentFiles.length > 0 ? (
          <div className="seal-file-list">
            {currentFiles.map((file, index) => (
              <div key={file.id} className="seal-file-item">
                <span className="seal-file-name">{file.name}</span>
                <div className="seal-file-actions">
                  <button
                    className="seal-file-action-btn"
                    onClick={() => handleRenameFile(file.id)}
                    title="重命名"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M22.994,5.195c-.011-.067-.277-1.662-1.378-2.774-1.111-1.09-2.712-1.355-2.779-1.366-.119-.021-.239,.005-.342,.068-.122,.075-3.047,1.913-9.049,7.886C3.12,15.305,1.482,17.791,1.415,17.894c-.045,.07-.073,.15-.079,.233l-.334,4.285c-.011,.146,.042,.289,.145,.393,.094,.094,.221,.146,.354,.146,.013,0,.026,0,.039-.001l4.306-.333c.083-.006,.162-.033,.232-.078,.103-.066,2.6-1.697,8.924-7.991,6.002-5.974,7.848-8.886,7.923-9.007,.064-.103,.089-.225,.07-.344ZM14.295,13.838c-5.54,5.514-8.14,7.427-8.661,7.792l-3.59,.278,.278-3.569c.368-.521,2.292-3.109,7.828-8.619,1.773-1.764,3.278-3.166,4.518-4.264,.484,.112,1.721,.468,2.595,1.326,.868,.851,1.23,2.046,1.346,2.526-1.108,1.24-2.525,2.75-4.314,4.531Zm5.095-5.419c-.236-.681-.669-1.608-1.427-2.352-.757-.742-1.703-1.166-2.396-1.397,1.807-1.549,2.902-2.326,3.292-2.59,.396,.092,1.362,.375,2.05,1.049,.675,.682,.963,1.645,1.058,2.042-.265,.388-1.039,1.469-2.577,3.247Z" fill="currentColor"/>
                    </svg>
                  </button>
                  <button
                    className="seal-file-action-btn"
                    onClick={() => handleDeleteFile(file.id)}
                    title="删除"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                  </button>
                  <button
                    className="seal-file-action-btn"
                    onClick={() => handleMoveFile(file.id, 'up')}
                    disabled={index === 0}
                    title="上移"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="m17.824,10.175l-4.717-4.717c-.61-.609-1.604-.61-2.214,0l-4.717,4.718.707.707,4.617-4.617v12.734h1V6.265l4.617,4.618.707-.707Z" fill="currentColor"/>
                    </svg>
                  </button>
                  <button
                    className="seal-file-action-btn"
                    onClick={() => handleMoveFile(file.id, 'down')}
                    disabled={index === currentFiles.length - 1}
                    title="下移"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="m17.117,13.118l-4.617,4.617V5h-1v12.733l-4.617-4.617-.707.707,4.718,4.717c.295.296.688.459,1.107.459s.812-.163,1.106-.459l4.717-4.716-.707-.707Z" fill="currentColor"/>
                    </svg>
                  </button>
                  <button
                    className="seal-file-action-btn"
                    onClick={() => handleDownloadFile(file.id)}
                    title="下载"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M8 11V2M8 11L4 7M8 11L12 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2 13H14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                  </button>
                  <button
                    className="seal-file-action-btn"
                    onClick={handleCompareClick}
                    title="对比"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="m1.535,10.992c.238.001.443-.166.49-.399l.321-1.593h2.359l.328,1.597c.046.226.245.389.476.39.309.002.542-.282.481-.585l-1.27-6.291c-.093-.459-.359-.834-.711-1.003-.159-.077-.327-.115-.494-.115-.194,0-.386.052-.561.155-.324.191-.556.534-.636.932l-1.267,6.318c-.062.307.172.593.485.595Zm1.762-6.716c.024-.118.088-.223.163-.267.029-.017.048-.017.055-.017.017,0,.037.005.061.017.037.018.126.115.164.299l.759,3.692h-1.952l.75-3.724Zm16.203,3.724h1c1.379,0,2.5-1.122,2.5-2.5,0-.861-.438-1.622-1.102-2.071.371-.363.602-.87.602-1.429,0-1.103-.897-2-2-2h-1c-.827,0-1.5.673-1.5,1.5v5c0,.827.673,1.5,1.5,1.5Zm-.5-6.5c0-.276.225-.5.5-.5h1c.552,0,1,.449,1,1s-.448,1-1,1h-1.5v-1.5Zm0,2.5h1.5c.827,0,1.5.673,1.5,1.5s-.673,1.5-1.5,1.5h-1c-.275,0-.5-.224-.5-.5v-2.5Zm4.414,5.507L.414,13.507c-.271.047-.454.306-.406.578.042.243.253.415.491.415.029,0,.058-.002.087-.007l10.676-1.857-3.166,8.629c-.205.708-.072,1.495.346,2.052.326.434.798.683,1.293.683h4.531c.495,0,.967-.249,1.293-.683.418-.557.551-1.344.335-2.085l-3.244-8.837,10.936-1.902c.271-.047.454-.306.406-.578-.047-.273-.312-.453-.578-.407Zm-8.655,13.209c-.097.129-.262.283-.493.283h-4.531c-.231,0-.396-.154-.493-.283-.23-.307-.303-.767-.195-1.14l2.954-8.049,2.943,8.016c.118.406.046.867-.185,1.173Z" fill="currentColor"/>
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="seal-file-upload-empty">
            <span className="empty-text">暂无文件</span>
          </div>
        )}
        <div className="seal-file-actions-bar">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            style={{ display: 'none' }}
            onChange={handleFileUpload}
          />
          <input
            ref={compareInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            style={{ display: 'none' }}
            onChange={handleCompareFileUpload}
          />
          <button
            className="seal-upload-button"
            onClick={() => fileInputRef.current?.click()}
          >
            上传{activeTab === 'seal' ? '用印文件' : '参考文件'}
          </button>
          {currentFiles.length > 0 && (
            <button
              className="seal-batch-download-button"
              onClick={handleBatchDownload}
            >
              批量下载
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

