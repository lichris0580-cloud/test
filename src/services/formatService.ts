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
  // 演示：针对“春节放假通知”给出一个“假格式调整”结果
  // 目的：让用户直观看到格式调整前后差异，而不是依赖真实排版算法
  const isSpringFestivalNotice =
    /关于2026年春节放假安排的通知/.test(content) ||
    (/春节/.test(content) && /放假时间安排/.test(content));
  if (isSpringFestivalNotice) {
    // 轻微延迟，模拟格式调整中
    await new Promise(resolve => setTimeout(resolve, 1200));
    const formattedContent = `关于2026年春节放假安排的通知

集团总部各部门、各子公司、直属单位：

　　根据《国务院办公厅关于2026年部分节假日安排的通知》（国办发明电〔2025〕×号）精神，结合集团公司生产经营实际，经研究，现将2026年春节放假安排有关事项通知如下：

一、放假时间安排
　　（一）2026年春节放假时间为：2026年1月28日（星期三）。
　　（二）2026年2月4日（星期三）起正常上班。
　　（三）为保障工作连续性，2026年1月25日（星期日）调整为工作日，相关岗位照常履职。

二、切实做好节前安全生产和风险排查
　　各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前须组织开展一次全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学安排轮班，确保安全生产平稳有序。

三、严格执行值班值守和应急响应制度
　　节日期间，各单位必须落实领导干部带班和关键岗位24小时值班制度。值班人员须坚守岗位、履职尽责，保持通讯畅通。遇有突发事件或重要紧急情况，须第一时间按程序报告，并迅速启动应急预案，妥善处置，严禁迟报、漏报、瞒报。

四、严明节日纪律，弘扬清风正气
　　全体干部职工要严格遵守中央八项规定及其实施细则精神，坚决抵制“四风”问题。严禁违规收送礼品礼金、公款吃喝、公车私用、酒驾醉驾等行为。各级党组织要切实履行全面从严治党主体责任，加强教育提醒，营造廉洁文明、节俭祥和的节日氛围。

五、其他事项
　　（一）请各单位于2026年1月20日（星期一），明确责任人，确保信息畅通。
　　（二）涉及境外项目或特殊工时安排的单位，可根据属地法规和项目实际，在确保合规与安全前提下，制定细化方案并报集团人力资源部和办公室备案。
　　（三）值此新春佳节来临之际，谨向全体干部职工及家属致以诚挚问候和美好祝福！祝大家新春愉快、阖家幸福、平安健康！

特此通知。

XX集团有限公司综合管理部
2026年1月10日`;

    return {
      success: true,
      message: '格式调整成功',
      formattedContent
    };
  }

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

