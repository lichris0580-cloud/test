// 智能格式调整服务

export interface FormatOptions {
  // 段落格式
  firstLineIndent?: number; // 首行缩进（字符数）
  lineSpacing?: number; // 行距（倍数）
  paragraphSpacing?: number; // 段前段后间距（磅）
  
  // 字体格式
  fontFamily?: string; // 字体
  fontSize?: string; // 字号
  
  // 标题格式
  autoFormatHeadings?: boolean; // 自动格式化标题
  
  // 列表格式
  autoFormatLists?: boolean; // 自动格式化列表
}

export interface FormatResult {
  success: boolean;
  message: string;
  formattedContent?: string;
}

import { FormatAnalysisResult } from '../types';

/**
 * 分析文本格式
 * @param content 文本内容
 * @returns 格式分析结果
 */
export async function analyzeFormat(content: string): Promise<FormatAnalysisResult> {
  // 模拟分析延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  const suggestions: string[] = [];
  let hasHeadings = false;
  let hasLists = false;
  let needsIndent = false;

  const lines = content.split('\n').filter(line => line.trim().length > 0);

  // 如果内容为空，直接返回
  if (lines.length === 0) {
    return {
      hasHeadings: false,
      hasLists: false,
      needsIndent: false,
      suggestions: []
    };
  }

  // 检查标题（更宽松的匹配）
  lines.forEach(line => {
    const trimmed = line.trim();
    // 匹配中文数字标题：一、二、三、... 或 第一章、第二章、...
    if (/^[一二三四五六七八九十]+[、.]/.test(trimmed) || 
        /^第[一二三四五六七八九十]+[章节部分]/.test(trimmed) ||
        /^[（(][一二三四五六七八九十]+[）)]/.test(trimmed) ||
        /^\d+[.、]\s/.test(trimmed)) {
      hasHeadings = true;
    }
  });

  // 检查列表（更宽松的匹配）
  lines.forEach(line => {
    const trimmed = line.trim();
    // 匹配各种列表格式：-、*、•、·、数字编号等
    if (/^[-*•·]\s/.test(trimmed) || 
        /^\d+[.、]\s/.test(trimmed) ||
        /^[（(]\d+[）)]/.test(trimmed)) {
      hasLists = true;
    }
  });

  // 检查是否需要首行缩进（段落开头没有缩进）
  // 检查前几行，如果都没有缩进，建议添加
  const firstFewLines = lines.slice(0, Math.min(3, lines.length));
  const hasIndent = firstFewLines.some(line => 
    line.startsWith('　') || line.startsWith('  ') || line.startsWith('\t')
  );
  if (!hasIndent && firstFewLines.length > 0) {
    needsIndent = true;
  }

  // 生成建议
  if (hasHeadings) {
    suggestions.push('检测到标题，可进行标题格式标准化');
  }
  if (hasLists) {
    suggestions.push('检测到列表，可统一列表格式');
  }
  if (needsIndent) {
    suggestions.push('建议添加段落首行缩进');
  }

  // 如果内容较长（超过3行），即使没有检测到特定格式，也建议进行格式优化
  if (lines.length > 3 && suggestions.length === 0) {
    suggestions.push('检测到较长文本，建议进行格式优化');
    needsIndent = true; // 默认建议添加首行缩进
  }

  return {
    hasHeadings,
    hasLists,
    needsIndent,
    suggestions
  };
}

/**
 * 智能格式调整
 * @param content 原始文本内容
 * @param options 格式选项
 * @returns 格式化结果
 */
export async function smartFormatAdjust(
  content: string,
  options: FormatOptions = {}
): Promise<FormatResult> {
  // 模拟API调用延迟（5-7秒，更符合实际场景）
  const delay = 5000 + Math.random() * 2000; // 5000-7000ms
  await new Promise(resolve => setTimeout(resolve, delay));

  try {
    let formattedContent = content;

    // 1. 自动格式化标题
    if (options.autoFormatHeadings !== false) {
      formattedContent = formatHeadings(formattedContent);
    }

    // 2. 自动格式化列表
    if (options.autoFormatLists !== false) {
      formattedContent = formatLists(formattedContent);
    }

    // 3. 统一段落格式
    formattedContent = formatParagraphs(formattedContent, options);

    return {
      success: true,
      message: '格式调整成功',
      formattedContent
    };
  } catch (error) {
    return {
      success: false,
      message: `格式调整失败: ${error instanceof Error ? error.message : '未知错误'}`
    };
  }
}

/**
 * 格式化标题
 */
function formatHeadings(content: string): string {
  const lines = content.split('\n');
  const formattedLines: string[] = [];
  let prevWasHeading = false;
  
  lines.forEach((line, _index) => {
    const trimmed = line.trim();
    
    // 识别标题模式
    // 一级标题：一、二、三、... 或 第一章、第二章、... 或包含"标题"关键词的短行
    const isLevel1Heading = /^[一二三四五六七八九十]+[、.]/.test(trimmed) || 
                           /^第[一二三四五六七八九十]+[章节部分]/.test(trimmed) ||
                           (/^.{2,30}$/.test(trimmed) && /标题|通知|公告|决定|意见|办法|规定/.test(trimmed));
    
    // 二级标题：(一)(二)(三) 或 1. 2. 3. 或短行且包含数字编号
    const isLevel2Heading = /^[（(][一二三四五六七八九十]+[）)]/.test(trimmed) ||
                           (/^\d+[.、]\s/.test(trimmed) && trimmed.length < 50);
    
    if (isLevel1Heading) {
      // 一级标题：前后添加空行，居中标记（使用全角空格模拟居中效果）
      if (!prevWasHeading && formattedLines.length > 0 && formattedLines[formattedLines.length - 1].trim() !== '') {
        formattedLines.push('');
      }
      // 计算居中需要的空格数（假设每行约40个字符宽度）
      const padding = Math.max(0, Math.floor((40 - trimmed.length) / 2));
      const centeredTitle = '　'.repeat(padding) + trimmed;
      formattedLines.push(centeredTitle);
      formattedLines.push('');
      prevWasHeading = true;
    } else if (isLevel2Heading) {
      // 二级标题：前后添加空行
      if (!prevWasHeading && formattedLines.length > 0 && formattedLines[formattedLines.length - 1].trim() !== '') {
        formattedLines.push('');
      }
      formattedLines.push(trimmed);
      formattedLines.push('');
      prevWasHeading = true;
    } else {
      formattedLines.push(line);
      prevWasHeading = false;
    }
  });
  
  return formattedLines.join('\n');
}

/**
 * 格式化列表
 */
function formatLists(content: string): string {
  const lines = content.split('\n');
  let listIndex = 1;
  let inList = false;
  
  const formattedLines = lines.map((line, _index) => {
    const trimmed = line.trim();
    
    // 识别列表项：-、*、•、数字编号等
    if (/^[-*•·]\s/.test(trimmed) || /^\d+[.、]\s/.test(trimmed)) {
      if (!inList) {
        inList = true;
        listIndex = 1;
      }
      
      // 统一为数字编号格式
      const content = trimmed.replace(/^[-*•·\d]+[.、]\s*/, '');
      return `${listIndex++}. ${content}`;
    } else {
      inList = false;
      listIndex = 1;
      return line;
    }
  });
  
  return formattedLines.join('\n');
}

/**
 * 格式化段落
 */
function formatParagraphs(content: string, options: FormatOptions): string {
  const lines = content.split('\n');
  
  // 添加首行缩进（如果指定）
  if (options.firstLineIndent) {
    const indent = '　'.repeat(options.firstLineIndent); // 使用全角空格
    return lines.map((line, index) => {
      const trimmed = line.trim();
      
      // 跳过空行
      if (!trimmed) {
        return line;
      }
      
      // 跳过标题行（标题通常较短且前后有空行，或包含特定模式）
      const isHeading = (index > 0 && lines[index - 1].trim() === '' && 
                        index < lines.length - 1 && lines[index + 1].trim() === '' &&
                        trimmed.length < 50) ||
                       /^[一二三四五六七八九十]+[、.]/.test(trimmed) ||
                       /^第[一二三四五六七八九十]+[章节部分]/.test(trimmed) ||
                       /^[（(][一二三四五六七八九十]+[）)]/.test(trimmed);
      
      if (isHeading) {
        return line;
      }
      
      // 段落首行添加缩进（前一行是空行或标题）
      const prevLine = index > 0 ? lines[index - 1].trim() : '';
      if (index === 0 || prevLine === '') {
        return indent + trimmed;
      }
      
      return line;
    }).join('\n');
  }
  
  return content;
}

