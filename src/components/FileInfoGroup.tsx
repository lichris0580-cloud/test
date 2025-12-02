import React, { useState, useEffect, useRef } from 'react';
import { extractFieldInfo } from '../services/aiService';
import { FormField, FillableField, UploadedFile } from '../types';
import './FileInfoGroup.css';

interface FileInfoGroupProps {
  onFieldChange?: (fieldId: string, value: string) => void;
  fields?: FormField[];
  onFileRecognized?: (fillableFields: FillableField[]) => void;
  onFileRecognitionStart?: () => void;
  setPasteDetected?: (value: boolean) => void;
  setIsProcessing?: (value: boolean) => void;
  bodyFiles?: UploadedFile[];
  attachmentFiles?: UploadedFile[];
  referenceFiles?: UploadedFile[];
  onBodyFilesChange?: (files: UploadedFile[]) => void;
  onAttachmentFilesChange?: (files: UploadedFile[]) => void;
  onReferenceFilesChange?: (files: UploadedFile[]) => void;
  onLanguageDetected?: (message: string) => void;
  onLanguageDetecting?: () => void;
  isReceivePage?: boolean;
}

export const FileInfoGroup: React.FC<FileInfoGroupProps> = React.memo(({ 
  onFieldChange, 
  fields = [], 
  onFileRecognized, 
  onFileRecognitionStart, 
  setPasteDetected, 
  setIsProcessing,
  bodyFiles: externalBodyFiles,
  attachmentFiles: externalAttachmentFiles,
  referenceFiles: externalReferenceFiles,
  onBodyFilesChange,
  onAttachmentFilesChange,
  onReferenceFilesChange,
  onLanguageDetected,
  onLanguageDetecting,
  isReceivePage = false
}) => {
  const [activeTab, setActiveTab] = useState<'body' | 'attachment' | 'reference'>('body');
  const [showFileSelectDialog, setShowFileSelectDialog] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [pendingFileType, setPendingFileType] = useState<'body' | 'attachment' | 'reference'>('body');
  const [selectedFileIndex, setSelectedFileIndex] = useState<number>(-1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 使用外部传入的文件列表，如果没有则使用内部状态
  const [internalBodyFiles, setInternalBodyFiles] = useState<UploadedFile[]>([]);
  const [internalAttachmentFiles, setInternalAttachmentFiles] = useState<UploadedFile[]>([]);
  const [internalReferenceFiles, setInternalReferenceFiles] = useState<UploadedFile[]>([]);
  
  const bodyFiles = externalBodyFiles !== undefined ? externalBodyFiles : internalBodyFiles;
  const attachmentFiles = externalAttachmentFiles !== undefined ? externalAttachmentFiles : internalAttachmentFiles;
  const referenceFiles = externalReferenceFiles !== undefined ? externalReferenceFiles : internalReferenceFiles;
  
  const setBodyFiles = (updater: (prev: UploadedFile[]) => UploadedFile[]) => {
    if (onBodyFilesChangeRef.current) {
      // 使用函数式更新，确保获取最新状态
      // 先从外部 prop 获取最新状态，如果没有则使用 ref
      const currentFiles = bodyFiles || bodyFilesRef.current || [];
      const newFiles = updater(currentFiles);
      // 更新 ref
      bodyFilesRef.current = newFiles;
      onBodyFilesChangeRef.current(newFiles);
    } else {
      setInternalBodyFiles(updater);
    }
  };
  
  const setAttachmentFiles = (updater: (prev: UploadedFile[]) => UploadedFile[]) => {
    if (onAttachmentFilesChange) {
      const newFiles = updater(attachmentFiles);
      onAttachmentFilesChange(newFiles);
    } else {
      setInternalAttachmentFiles(updater);
    }
  };
  
  const setReferenceFiles = (updater: (prev: UploadedFile[]) => UploadedFile[]) => {
    if (onReferenceFilesChange) {
      const newFiles = updater(referenceFiles);
      onReferenceFilesChange(newFiles);
    } else {
      setInternalReferenceFiles(updater);
    }
  };
  const onFieldChangeRef = useRef(onFieldChange);
  const onFileRecognizedRef = useRef(onFileRecognized);
  const onFileRecognitionStartRef = useRef(onFileRecognitionStart);
  const fieldsRef = useRef(fields);
  const bodyFilesRef = useRef(bodyFiles);
  const onBodyFilesChangeRef = useRef(onBodyFilesChange);
  
  // 保持回调函数和字段引用最新
  useEffect(() => {
    onFileRecognizedRef.current = onFileRecognized;
    onFileRecognitionStartRef.current = onFileRecognitionStart;
    fieldsRef.current = fields;
    bodyFilesRef.current = bodyFiles;
    onBodyFilesChangeRef.current = onBodyFilesChange;
  }, [onFileRecognized, onFileRecognitionStart, fields, bodyFiles, onBodyFilesChange]);
  
  // 只在初始化时更新 bodyFilesRef，之后完全手动维护
  // 这样可以避免在异步操作中添加翻译文件时，ref 被 prop 覆盖
  useEffect(() => {
    // 只在 ref 为空时初始化，之后不再自动更新
    if (!bodyFilesRef.current || bodyFilesRef.current.length === 0) {
      bodyFilesRef.current = bodyFiles;
    }
    // 注意：这里不再自动更新 ref，避免覆盖异步操作中的更新
    // ref 的更新完全由 setBodyFiles 和添加翻译文件的逻辑手动维护
  }, [bodyFiles]);
  
  
  // 保持 onFieldChange 引用最新
  useEffect(() => {
    onFieldChangeRef.current = onFieldChange;
  }, [onFieldChange]);

  // 使用 useMemo 确保 tabs 数组在依赖变化时重新计算
  const tabs = React.useMemo(() => [
    { id: 'body' as const, label: '正文信息', count: bodyFiles.length },
    { id: 'attachment' as const, label: '附件信息', count: attachmentFiles.length },
    { id: 'reference' as const, label: '参考文件', count: referenceFiles.length },
  ], [bodyFiles.length, attachmentFiles.length, referenceFiles.length]);

  // 模拟读取文件内容
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const simulateFileContent = (_fileName: string, isEnglish: boolean = false): string => {
    if (isEnglish) {
      // 英文文件内容
      return `Title: Notice on 2024 Annual Work Summary

Department: Digital Technology Company
Author: Li Changmin
Date: 2024-12-20

This is a notice document regarding the annual work summary. The document contains multiple identifiable field information, including title, department, author, and date.

Please complete the writing and submission of the work summary according to the requirements.`;
    } else {
      // 中文文件内容
      const sampleContent = `标题：关于2024年度工作总结的通知

部门：数科公司
作者：拟稿人XXX
日期：2024-12-20

这是一份关于年度工作总结的通知文件。文件内容包含多个可识别的字段信息，包括标题、部门、作者和日期等。

请各部门按照要求完成工作总结的撰写和提交工作。`;
      
      return sampleContent;
    }
  };

  // 模拟文件上传（未使用，已注释）
  /*
  const simulateFileUpload = (fileType: 'body' | 'attachment' | 'reference'): UploadedFile => {
    let fileName: string;
    let fileType_ext: string;
    let fileSize: number;
    
    if (fileType === 'body') {
      // 正文信息：固定生成"通知.docx"（用于测试）
      fileName = '通知.docx';
      fileType_ext = 'docx';
      fileSize = 256000; // 256KB
    } else {
      const fileNames = {
        attachment: ['附件1', '相关材料', '补充文档'],
        reference: ['参考文件1', '参考资料', '相关文档']
      };
      
      const randomName = fileNames[fileType][Math.floor(Math.random() * fileNames[fileType].length)];
      fileName = `${randomName}.pdf`;
      fileType_ext = 'pdf';
      fileSize = Math.floor(Math.random() * 5000000) + 100000; // 100KB - 5MB
    }
    
    return {
      id: `${fileType}_${Date.now()}`,
      name: fileName,
      size: fileSize,
      type: fileType_ext,
      uploadTime: new Date()
    };
  };
  */

  // 处理文件选择
  const handleFileSelect = (fileType: 'body' | 'attachment' | 'reference') => {
    // 触发文件选择器
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('accept', fileType === 'body' ? '.docx,.doc' : '.pdf,.docx,.doc,.xlsx,.xls');
      fileInputRef.current.setAttribute('multiple', 'multiple');
      fileInputRef.current.click();
      setPendingFileType(fileType);
    }
  };

  // 处理文件选择器变化
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (files.length === 1) {
      // 单个文件，直接处理
      processFile(files[0], pendingFileType);
    } else {
      // 多个文件，显示选择对话框
      setPendingFiles(files);
      setShowFileSelectDialog(true);
    }

    // 清空 input，以便下次选择相同文件时也能触发 change 事件
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 处理文件选择对话框中的文件选择（临时选中）
  const handleSelectFileForForm = (index: number) => {
    setSelectedFileIndex(index);
  };

  // 确认选择文件
  const handleConfirmFileSelection = () => {
    if (selectedFileIndex >= 0 && selectedFileIndex < pendingFiles.length) {
      const selectedFile = pendingFiles[selectedFileIndex];
      setShowFileSelectDialog(false);
      // 处理所有文件（用于翻译），但只对选中的文件进行表单填写
      processFiles(pendingFiles, pendingFileType, selectedFile);
      setPendingFiles([]);
      setSelectedFileIndex(-1);
    }
  };

  // 处理文件（用于表单填写）
  const processFile = async (file: File, fileType: 'body' | 'attachment' | 'reference') => {
    await processFiles([file], fileType, file);
  };

  // 处理多个文件
  const processFiles = async (files: File[], fileType: 'body' | 'attachment' | 'reference', formFile: File) => {
    if (fileType === 'body') {
      // 先一次性添加所有文件到列表
      const uploadedFiles: UploadedFile[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // 随机生成英文或中文内容（50% 概率）
        const isEnglishContent = Math.random() > 0.5;
        
        // 根据语言决定文件名（使用模拟文件名）
        let finalFileName: string;
        if (isEnglishContent) {
          finalFileName = `Notice${i + 1 > 1 ? i + 1 : ''}.docx`;
        } else {
          finalFileName = `通知${i + 1 > 1 ? i + 1 : ''}.docx`;
        }
        
        const uploadedFile: UploadedFile = {
          id: `body_${Date.now()}_${i}_${Math.random()}`,
          name: finalFileName,
          size: file.size,
          type: 'docx',
          uploadTime: new Date()
        };
        uploadedFiles.push(uploadedFile);
      }
      
      // 一次性添加所有文件
      setBodyFiles(prev => {
        const newFiles = [...prev, ...uploadedFiles];
        // 更新 ref
        if (onBodyFilesChangeRef.current) {
          bodyFilesRef.current = newFiles;
        }
        return newFiles;
      });
      
      // 等待一下，确保文件列表已更新
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // 再次确认 ref 包含所有原始文件（防止被 useEffect 覆盖）
      if (onBodyFilesChangeRef.current) {
        // 如果 ref 不完整，从 prop 获取并更新
        const currentRefFiles = bodyFilesRef.current || [];
        const propFiles = bodyFiles || [];
        
        // 检查 ref 是否包含所有原始文件
        const refFileIds = new Set(currentRefFiles.map(f => f.id));
        const missingOriginalFiles = propFiles.filter(f => 
          !refFileIds.has(f.id) && !f.name.includes('_CN')
        );
        
        if (missingOriginalFiles.length > 0) {
          // 合并缺失的原始文件到 ref
          const mergedFiles = [...currentRefFiles];
          missingOriginalFiles.forEach(file => {
            mergedFiles.push(file);
          });
          bodyFilesRef.current = mergedFiles;
        }
      }
      
      // 依次处理每个文件的翻译
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploadedFile = uploadedFiles[i];
        const isFormFile = file === formFile;
        
        // 随机生成英文或中文内容（50% 概率）
        const isEnglishContent = uploadedFile.name.startsWith('Notice');
        const fileContent = simulateFileContent(`文件${i + 1}`, isEnglishContent);
        
        // 延迟后开始语言检测
        await new Promise(resolve => setTimeout(resolve, 500));
        onLanguageDetecting?.();
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // 如果是英文，生成翻译件
        if (isEnglishContent) {
          const translationDelay = 3000 + Math.random() * 2000;
          await new Promise(resolve => setTimeout(resolve, translationDelay));
          
          // 生成中文文件名
          const fileNameWithoutExt = uploadedFile.name.replace(/\.[^/.]+$/, '');
          const fileExt = uploadedFile.name.match(/\.[^/.]+$/)?.[0] || '.docx';
          const chineseFileName = `${fileNameWithoutExt}_CN${fileExt}`;
          
          const chineseFile: UploadedFile = {
            id: `body_${Date.now()}_cn_${i}_${Math.random()}`,
            name: chineseFileName,
            size: file.size,
            type: uploadedFile.type,
            uploadTime: new Date()
          };
          
          // 添加到文件列表（在原文件之后）
          // 直接使用 ref 中保存的最新文件列表，确保能找到原文件
          if (onBodyFilesChangeRef.current) {
            // 从 ref 获取最新的文件列表（包含所有原始文件和之前添加的翻译文件）
            // 如果 ref 为空或长度不够，从 prop 获取并更新 ref
            let currentFiles = bodyFilesRef.current || [];
            if (currentFiles.length === 0 || currentFiles.length < bodyFiles.length) {
              currentFiles = bodyFiles || [];
              bodyFilesRef.current = currentFiles;
            }
            
            // 查找原文件的位置
            const originalFileIndex = currentFiles.findIndex(f => f.id === uploadedFile.id);
            if (originalFileIndex >= 0) {
              // 在原文件之后插入翻译文件
              const newFiles = [...currentFiles];
              newFiles.splice(originalFileIndex + 1, 0, chineseFile);
              // 更新 ref 和状态
              bodyFilesRef.current = newFiles;
              onBodyFilesChangeRef.current(newFiles);
            } else {
              // 如果找不到原文件，说明 ref 可能不完整，尝试从 prop 获取
              const propFiles = bodyFiles || [];
              const propOriginalFileIndex = propFiles.findIndex(f => f.id === uploadedFile.id);
              if (propOriginalFileIndex >= 0) {
                // 合并 ref 和 prop 的文件，确保不丢失任何文件
                const mergedFiles = [...currentFiles];
                // 添加 prop 中但 ref 中没有的文件
                propFiles.forEach(propFile => {
                  if (!mergedFiles.find(f => f.id === propFile.id)) {
                    mergedFiles.push(propFile);
                  }
                });
                // 重新排序，确保原文件在正确位置
                mergedFiles.sort((a, b) => {
                  const aIndex = propFiles.findIndex(f => f.id === a.id);
                  const bIndex = propFiles.findIndex(f => f.id === b.id);
                  return aIndex - bIndex;
                });
                // 找到原文件位置并插入翻译文件
                const finalOriginalIndex = mergedFiles.findIndex(f => f.id === uploadedFile.id);
                if (finalOriginalIndex >= 0) {
                  mergedFiles.splice(finalOriginalIndex + 1, 0, chineseFile);
                } else {
                  mergedFiles.push(chineseFile);
                }
                bodyFilesRef.current = mergedFiles;
                onBodyFilesChangeRef.current(mergedFiles);
              } else {
                // 如果还是找不到，直接追加
                const newFiles = [...currentFiles, chineseFile];
                bodyFilesRef.current = newFiles;
                onBodyFilesChangeRef.current(newFiles);
              }
            }
          } else {
            // 如果没有外部回调，使用内部状态
            setInternalBodyFiles(prev => {
              const currentFiles = [...prev];
              const originalFileIndex = currentFiles.findIndex(f => f.id === uploadedFile.id);
              if (originalFileIndex >= 0) {
                const newFiles = [...currentFiles];
                newFiles.splice(originalFileIndex + 1, 0, chineseFile);
                return newFiles;
              }
              return [...currentFiles, chineseFile];
            });
          }
          
          if (onLanguageDetected && i === files.length - 1) {
            // 只在最后一个文件处理完时显示提示
            onLanguageDetected('识别到英文正文，已自动生成译文文件');
          }
        } else {
          if (onLanguageDetected && i === files.length - 1) {
            onLanguageDetected('');
          }
        }
        
        // 只对选中的文件进行表单填写
        if (isFormFile) {
          setTimeout(async () => {
            const currentFields = fieldsRef.current;
            if (currentFields.length > 0 && onFileRecognizedRef.current) {
              const emptyFields = currentFields.filter(f => !f.value && f.required);
              
              if (emptyFields.length > 0) {
                setTimeout(() => {
                  onFileRecognitionStartRef.current?.();
                }, 300);
                
                try {
                  const results = await extractFieldInfo(fileContent, emptyFields);
                  const newFillableFields: FillableField[] = results.map(result => {
                    const field = currentFields.find(f => f.id === result.fieldId);
                    return {
                      fieldId: result.fieldId,
                      label: field?.label || result.fieldId,
                      extractedValue: result.extractedValue,
                      confidence: result.confidence
                    };
                  });
                  onFileRecognizedRef.current?.(newFillableFields);
                } catch (error) {
                  console.error('AI识别失败:', error);
                  setPasteDetected?.(false);
                } finally {
                  setIsProcessing?.(false);
                }
              } else {
                setPasteDetected?.(false);
                setIsProcessing?.(false);
              }
            }
          }, 100);
        }
      }
    } else {
      // 附件和参考文件直接添加
      files.forEach(file => {
        const uploadedFile: UploadedFile = {
          id: `${fileType}_${Date.now()}_${Math.random()}`,
          name: file.name,
          size: file.size,
          type: file.name.split('.').pop() || '',
          uploadTime: new Date()
        };
        if (fileType === 'attachment') {
          setAttachmentFiles(prev => [...prev, uploadedFile]);
        } else {
          setReferenceFiles(prev => [...prev, uploadedFile]);
        }
      });
    }
  };


  const handleFileUpload = async (fileType: 'body' | 'attachment' | 'reference') => {
    // 触发文件选择器
    handleFileSelect(fileType);
  };

  // 当 bodyFiles 变化时，更新标题（暂时注释掉，测试文件是否能正常显示）
  // useEffect(() => {
  //   if (bodyFiles.length === 0) {
  //     if (lastTitleRef.current !== '') {
  //       lastTitleRef.current = '';
  //       setTimeout(() => {
  //         onFieldChangeRef.current?.('bodyTitle', '');
  //       }, 200);
  //     }
  //     return;
  //   }
  //   
  //   const timeoutId = setTimeout(() => {
  //     const firstFile = bodyFiles[bodyFiles.length - 1];
  //     const newTitle = firstFile.name.replace(/\.[^/.]+$/, '');
  //     
  //     if (newTitle !== lastTitleRef.current) {
  //       lastTitleRef.current = newTitle;
  //       setTimeout(() => {
  //         onFieldChangeRef.current?.('bodyTitle', newTitle);
  //       }, 200);
  //     }
  //   }, 200);
  //   
  //   return () => clearTimeout(timeoutId);
  // }, [bodyFiles]);

  const handleFileDelete = (fileId: string, fileType: 'body' | 'attachment' | 'reference') => {
    if (fileType === 'body') {
      setBodyFiles(prev => prev.filter(f => f.id !== fileId));
    } else if (fileType === 'attachment') {
      setAttachmentFiles(prev => prev.filter(f => f.id !== fileId));
    } else {
      setReferenceFiles(prev => prev.filter(f => f.id !== fileId));
    }
  };

  // 格式化文件大小（未使用，已注释）
  /*
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };
  */

  const getFileIcon = (type: string): string => {
    // 使用红色PDF图标样式
    if (type === 'pdf') {
      return '📕';
    }
    // DOCX文件使用蓝色文档图标
    if (type === 'docx' || type === 'doc') {
      return '📄';
    }
    const iconMap: Record<string, string> = {
      'xlsx': '📊',
      'pptx': '📽️',
      'zip': '📦',
      'txt': '📝'
    };
    return iconMap[type] || '📄';
  };

  const handleFileEdit = (fileId: string) => {
    // 模拟编辑功能
    console.log('编辑文件:', fileId);
  };

  const handleFileDownload = (file: UploadedFile) => {
    // 模拟下载功能
    console.log('下载文件:', file.name);
  };

  const renderFileList = (files: UploadedFile[], fileType: 'body' | 'attachment' | 'reference') => {
    if (files.length === 0) {
      return (
        <div className="file-upload-empty">
          <span className="empty-text">
            {fileType === 'body' ? '暂无正文文件' : fileType === 'attachment' ? '暂无附件' : '暂无参考文件'}
          </span>
        </div>
      );
    }

    return (
      <div className="file-list">
        {files.map(file => (
          <div key={file.id} className="file-item">
            <div className="file-info">
              <span className="file-icon">{getFileIcon(file.type)}</span>
              <span className="file-name">{file.name}</span>
            </div>
            <div className="file-actions">
              <button
                className="file-action-button edit"
                onClick={() => handleFileEdit(file.id)}
                title="编辑"
              >
                ✎
              </button>
              <button
                className="file-action-button delete"
                onClick={() => handleFileDelete(file.id, fileType)}
                title="删除"
              >
                🗑
              </button>
              <button
                className="file-action-button download"
                onClick={() => handleFileDownload(file)}
                title="下载"
              >
                ⬇
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderActionButtons = (fileType: 'body' | 'attachment' | 'reference') => {
    if (fileType === 'body') {
      if (isReceivePage) {
        // 收文页面保持原有逻辑
        return (
          <div className="file-action-buttons">
            <button 
              className="action-button"
              onClick={() => handleFileUpload('body')}
            >
              上传正文
            </button>
            <button className="action-button">插入收文章</button>
            {bodyFiles.length > 0 && (
              <button className="action-button batch-download">批量下载</button>
            )}
          </div>
        );
      } else {
        // 发文页面：去掉上传正文和插入收文章，添加编辑正文
        return (
          <div className="file-action-buttons">
            <button className="action-button">编辑正文</button>
            {bodyFiles.length > 0 && (
              <button className="action-button batch-download">批量下载</button>
            )}
          </div>
        );
      }
    } else if (fileType === 'attachment') {
      return (
        <div className="file-action-buttons">
          <button 
            className="action-button"
            onClick={() => handleFileUpload('attachment')}
          >
            上传附件
          </button>
          {attachmentFiles.length > 0 && (
            <button className="action-button batch-download">批量下载</button>
          )}
        </div>
      );
    } else {
      return (
        <div className="file-action-buttons">
          <button 
            className="action-button"
            onClick={() => handleFileUpload('reference')}
          >
            上传参考文件
          </button>
          {referenceFiles.length > 0 && (
            <button className="action-button batch-download">批量下载</button>
          )}
        </div>
      );
    }
  };

  return (
    <>
      {/* 隐藏的文件选择器 */}
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
        multiple
      />
      
      {/* 文件选择对话框 */}
      {showFileSelectDialog && (
        <div className="file-select-overlay" onClick={(e) => {
          if (e.target === e.currentTarget) {
            setShowFileSelectDialog(false);
            setPendingFiles([]);
            setSelectedFileIndex(-1);
          }
        }}>
          <div className="file-select-dialog">
            <div className="file-select-header">
              <h3>选择文件进行表单填写</h3>
              <p>已选择 {pendingFiles.length} 个文件，请选择一个文件进行表单填写</p>
            </div>
            <div className="file-select-content">
              {pendingFiles.map((file, index) => (
                <div
                  key={index}
                  className={`file-select-item ${selectedFileIndex === index ? 'selected' : ''}`}
                  onClick={() => handleSelectFileForForm(index)}
                >
                  <div className="file-select-icon">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M5 2C4.44772 2 4 2.44772 4 3V17C4 17.5523 4.44772 18 5 18H15C15.5523 18 16 17.5523 16 17V6L11 1H5Z" stroke="#666" strokeWidth="1.5" fill="none"/>
                      <path d="M11 1V6H16" stroke="#666" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <span className="file-select-name">{file.name}</span>
                  {selectedFileIndex === index && (
                    <div className="file-select-check">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13.333 4L6 11.333 2.667 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="file-select-footer">
              <button
                className="file-select-button cancel"
                onClick={() => {
                  setShowFileSelectDialog(false);
                  setPendingFiles([]);
                  setSelectedFileIndex(-1);
                }}
              >
                取消
              </button>
              <button
                className="file-select-button confirm"
                onClick={handleConfirmFileSelection}
                disabled={selectedFileIndex < 0}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      )}
      
    <div className="file-info-group">
      <div className="file-info-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`file-info-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.count > 0 && <span className="tab-count">{tab.count}</span>}
          </button>
        ))}
      </div>
      <div className="file-info-content">
        {activeTab === 'body' && (
          <div className="file-info-panel">
            {renderFileList(bodyFiles, 'body')}
            {renderActionButtons('body')}
          </div>
        )}
        {activeTab === 'attachment' && (
          <div className="file-info-panel">
            {renderFileList(attachmentFiles, 'attachment')}
            {renderActionButtons('attachment')}
          </div>
        )}
        {activeTab === 'reference' && (
          <div className="file-info-panel">
            {renderFileList(referenceFiles, 'reference')}
            {renderActionButtons('reference')}
          </div>
        )}
      </div>
    </div>
    </>
  );
});

