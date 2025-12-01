// 表单字段类型
export interface FormField {
  id: string;
  label: string;
  value: string;
  required: boolean;
  type: 'text' | 'date' | 'select' | 'textarea' | 'radio';
  options?: string[]; // 用于select和radio类型
  group?: string; // 字段分组（发文类型、基础信息）
  span?: number; // 字段占用的列数（1或2），默认为1
  row?: number; // 字段所在的行，用于并排显示
}

// AI识别结果
export interface AIExtractionResult {
  fieldId: string;
  extractedValue: string;
  confidence: number;
}

// 可填充字段提示
export interface FillableField {
  fieldId: string;
  label: string;
  extractedValue: string;
  confidence: number;
}

// 格式分析结果
export interface FormatAnalysisResult {
  hasHeadings: boolean;
  hasLists: boolean;
  needsIndent: boolean;
  suggestions: string[];
}

// 上传的文件
export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadTime: Date;
}

// 智能核稿错误
export interface ProofreadError {
  id: string;
  originalText: string;
  suggestedText: string;
  errorType: 'similar_sound' | 'similar_shape' | 'typo' | 'grammar' | 'other';
  errorReason: string;
  position: number;
  length: number;
}


