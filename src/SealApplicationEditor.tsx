import React, { useState } from 'react';
import { SealApplicationFormPanel } from './components/SealApplicationFormPanel';
import { FormField, UploadedFile } from './types';
import './SealApplicationEditor.css';

const initialFields: FormField[] = [
  { id: 'documentName', label: '用印文件名称', value: '', required: true, type: 'text', group: '申请信息', row: 1, span: 2 },
  { id: 'company', label: '申请公司', value: '集团公司', required: true, type: 'select', options: ['集团公司', '数科公司', '智科公司'], group: '申请信息', row: 2, span: 1 },
  { id: 'department', label: '申请部门', value: '综合管理部', required: true, type: 'select', options: ['综合管理部', '集团办', '数科公司', '智科公司', '其他部门'], group: '申请信息', row: 2, span: 1 },
  { id: 'applicant', label: '申请人', value: 'XXX', required: false, type: 'text', group: '申请信息', row: 3, span: 1 },
  { id: 'sealCount', label: '盖章数量', value: '', required: true, type: 'text', group: '申请信息', row: 3, span: 1 },
  { id: 'recipientUnit', label: '发往单位', value: '', required: true, type: 'text', group: '申请信息', row: 4, span: 2 },
  { id: 'sealType', label: '印章类型', value: '', required: true, type: 'radio', options: ['公司印章', '党纪工团印章', '部门印章', '业务专用章', '壳公司公章', '电子签名'], group: '申请信息', row: 5, span: 2 },
  { id: 'sealName', label: '印章名称', value: '', required: true, type: 'select', options: ['公司公章', '合同专用章', '财务专用章', '法人章', '其他'], group: '申请信息', row: 6, span: 1 },
  { id: 'applicationMethod', label: '用印方式', value: '', required: true, type: 'radio', options: ['实体章', '电子章'], group: '申请信息', row: 6, span: 1 },
  { id: 'hasApprovalRecord', label: '是否有审批记录', value: '', required: true, type: 'radio', options: ['是', '否'], group: '申请信息', row: 7, span: 2 },
  { id: 'reason', label: '用印事由说明', value: '', required: true, type: 'textarea', group: '申请信息', row: 8, span: 2 },
  { id: 'comments', label: '意见', value: '', required: true, type: 'textarea', group: '意见', row: 1, span: 2 },
];

// 模拟已上传的文件
const initialSealFile: UploadedFile = {
  id: 'seal_file_1',
  name: '20.中国——阿拉伯国家博览会秘书处关于邀请参加第七届中国——阿拉伯国家博览会.pdf',
  size: 256000,
  type: 'pdf',
  uploadTime: new Date()
};

export const SealApplicationEditor: React.FC = () => {
  const [fields, setFields] = useState<FormField[]>(initialFields);
  const [sealFiles, setSealFiles] = useState<UploadedFile[]>([initialSealFile]);
  const [referenceFiles, setReferenceFiles] = useState<UploadedFile[]>([]);

  // 处理字段值变化
  const handleFieldChange = (fieldId: string, value: string) => {
    setFields(prev => prev.map(f => 
      f.id === fieldId ? { ...f, value } : f
    ));
  };

  // 处理提交
  const handleSubmit = () => {
    // 验证必填字段
    const requiredFields = fields.filter(f => f.required && !f.value);
    if (requiredFields.length > 0) {
      alert(`请填写必填字段：${requiredFields.map(f => f.label).join('、')}`);
      return;
    }
    
    console.log('提交用印申请:', { fields, sealFiles, referenceFiles });
    alert('提交成功！');
  };

  // 处理保存
  const handleSave = () => {
    console.log('保存:', { fields, sealFiles, referenceFiles });
    alert('已保存！');
  };

  // 处理显示流程图
  const handleShowFlowchart = () => {
    console.log('显示流程图');
    // 这里可以打开流程图对话框或导航到流程图页面
    alert('流程图功能');
  };

  return (
    <div className="seal-application-container">
      <div className="seal-application-layout">
        <div className="seal-form-panel-wrapper">
          <SealApplicationFormPanel
            fields={fields}
            onFieldChange={handleFieldChange}
            onSubmit={handleSubmit}
            onSaveDraft={handleSave}
            onShowFlowchart={handleShowFlowchart}
            sealFiles={sealFiles}
            referenceFiles={referenceFiles}
            onSealFilesChange={setSealFiles}
            onReferenceFilesChange={setReferenceFiles}
          />
        </div>
      </div>
    </div>
  );
};

