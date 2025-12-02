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

// 智能拟稿配置
export interface DraftGenerationConfig {
  documentType: string; // 一级类型
  secondaryType: string; // 二级类型
  documentKind: string; // 文种
  title: string; // 标题
  theme: string; // 主题
  style: string; // 风格
  length: string; // 长度
  tone: string; // 语调
  additionalRequirements: string; // 附加要求（主要内容）
  insertMode: 'replace' | 'insert'; // 插入模式：覆盖或插入
}

// 拟稿生成状态
export type DraftGenerationStatus = 'idle' | 'generating' | 'completed' | 'stopped' | 'error';

// 拟稿生成结果
export interface DraftGenerationResult {
  content: string;
  status: DraftGenerationStatus;
  error?: string;
}

// 智能摘要 - 基本要素
export interface SummaryBasicInfo {
  time?: string; // 时间
  subject?: string; // 主体
  theme?: string; // 主题
  meetingTime?: string; // 会议时间
  participants?: string[]; // 参会单位
  coreIssues?: string[]; // 核心议题
}

// 智能摘要 - 关键词
export interface SummaryKeyword {
  text: string;
  relevance: number; // 相关性分数
}

// 智能摘要 - 摘要段落（带定位信息）
export interface SummaryParagraph {
  content: string;
  position?: number; // 在原文中的位置
  length?: number; // 长度
}

// 智能摘要 - 督办任务建议
export interface TaskSuggestion {
  id: string;
  taskTitle: string; // 任务标题
  taskContent: string; // 任务内容
  documentNumber?: string; // 文件/纪要编号
}

// 智能摘要结果
export interface SummaryResult {
  basicInfo: SummaryBasicInfo;
  keywords: SummaryKeyword[];
  summaryParagraphs: SummaryParagraph[];
  taskSuggestions: TaskSuggestion[];
}

// 智能摘要生成状态
export type SummaryGenerationStatus = 'idle' | 'generating' | 'completed' | 'stopped' | 'error';

// 快捷追问选项
export interface QuickQuestion {
  id: string;
  text: string;
}


