import { ProofreadError } from '../types';

/**
 * 智能核稿服务 - 检测文本中的错误
 * @param content 文本内容
 * @returns 检测到的错误列表
 */
export async function detectProofreadErrors(content: string): Promise<ProofreadError[]> {
  // 模拟API调用延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  const errors: ProofreadError[] = [];

  if (!content || content.trim().length === 0) {
    return errors;
  }

  const text = content;

  // 发文页（放假通知）演示：固定核稿结果，不随机
  const isSpringFestivalNotice =
    /关于2026年春节放假安排的通知/.test(text) ||
    (/春节/.test(text) && /放假时间安排/.test(text) && /值班值守/.test(text));

  if (isSpringFestivalNotice) {
    const pushByMatch = (opts: {
      id: string;
      original: string;
      suggested: string;
      reason: string;
      type?: ProofreadError['errorType'];
      occurrence?: number;
    }) => {
      const { id, original, suggested, reason, type = 'other', occurrence = 0 } = opts;
      let fromIndex = 0;
      let index = -1;
      for (let i = 0; i <= occurrence; i++) {
        index = text.indexOf(original, fromIndex);
        if (index === -1) break;
        fromIndex = index + Math.max(1, original.length);
      }
      if (index === -1) return;

      errors.push({
        id,
        originalText: original,
        suggestedText: suggested,
        errorType: type,
        errorReason: reason,
        position: index,
        length: original.length
      });
    };

    // 1) 文号里的占位符（×）演示
    pushByMatch({
      id: 'spring_doc_number',
      original: '国办发明电〔2025〕×号',
      suggested: '国办发明电〔2025〕1号',
      reason: '规范性表达（文号需使用正式编号）',
      type: 'other'
    });

    // 2) 放假时间表述（演示“补全时间区间”）
    pushByMatch({
      id: 'spring_holiday_range',
      original: '2026年春节放假时间为：2026年1月28日（星期三）。',
      suggested: '2026年春节放假时间为：2026年1月28日（星期三）至2月3日（星期二）。',
      reason: '信息完整性（建议补全放假起止时间）',
      type: 'other'
    });

    // 3) 用语更规范
    pushByMatch({
      id: 'spring_report_wording',
      original: '第一时间按程序报告',
      suggested: '第一时间按规定程序报告',
      reason: '措辞规范（公文常用“规定程序”）',
      type: 'grammar'
    });

    // 4) 风险提示更完整
    pushByMatch({
      id: 'spring_report_complete',
      original: '严禁迟报、漏报、瞒报',
      suggested: '严禁迟报、漏报、瞒报、谎报',
      reason: '完整性（常见表述包含“谎报”）',
      type: 'other'
    });

    // 5) 主送对象建议加“请”更符合行文习惯（演示）
    pushByMatch({
      id: 'spring_main_recipient_hint',
      original: '集团总部各部门、各子公司、直属单位：',
      suggested: '集团总部各部门、各子公司、直属单位：\n请遵照执行。',
      reason: '行文习惯（可增加执行提示语）',
      type: 'other'
    });

    return errors.sort((a, b) => a.position - b.position);
  }

  // 模拟检测常见错误
  // 1. 音/形相似错误
  const similarSoundErrors = [
    { original: '的', suggested: '地', reason: '音/形相似错误' },
    { original: '在', suggested: '再', reason: '音/形相似错误' },
    { original: '做', suggested: '作', reason: '音/形相似错误' },
    { original: '需要', suggested: '须要', reason: '音/形相似错误' },
  ];

  // 2. 常见错别字（未使用，保留以备将来使用）
  /*
  const typoErrors = [
    { original: '通知', suggested: '通知', reason: '常见错别字' },
    { original: '文件', suggested: '文档', reason: '常见错别字' },
  ];
  */

  // 检测错误
  let errorId = 0;

  // 检测音/形相似错误
  similarSoundErrors.forEach(({ original, suggested, reason }) => {
    let index = 0;
    while ((index = text.indexOf(original, index)) !== -1) {
      // 随机决定是否标记为错误（模拟AI检测）
      if (Math.random() > 0.7) {
        errors.push({
          id: `error_${errorId++}`,
          originalText: original,
          suggestedText: suggested,
          errorType: 'similar_sound',
          errorReason: reason,
          position: index,
          length: original.length,
        });
      }
      index += original.length;
    }
  });

  // 如果没有检测到错误，生成一些模拟错误用于演示
  if (errors.length === 0 && text.length > 10) {
    // 随机生成一些模拟错误（包括 Figma 设计中的示例）
    const mockErrors = [
      { original: '下工夫', suggested: '下功夫', reason: '音/形相似错误', type: 'similar_sound' as const },
      { original: '的', suggested: '地', reason: '音/形相似错误', type: 'similar_sound' as const },
      { original: '在', suggested: '再', reason: '音/形相似错误', type: 'similar_sound' as const },
      { original: '需要', suggested: '须要', reason: '音/形相似错误', type: 'similar_sound' as const },
    ];

    mockErrors.forEach(({ original, suggested, reason, type }) => {
      const index = text.indexOf(original);
      if (index !== -1) {
        // 如果找到"下工夫"，优先添加这个错误（Figma 示例）
        if (original === '下工夫' || Math.random() > 0.6) {
          errors.push({
            id: `error_${errorId++}`,
            originalText: original,
            suggestedText: suggested,
            errorType: type,
            errorReason: reason,
            position: index,
            length: original.length,
          });
        }
      }
    });
  }

  // 按位置排序
  return errors.sort((a, b) => a.position - b.position);
}

/**
 * 替换文本中的错误
 * @param content 原始文本
 * @param errorId 错误ID
 * @param replacement 替换文本
 * @returns 替换后的文本
 */
export function replaceError(
  content: string,
  errorId: string,
  errors: ProofreadError[],
  replacement?: string
): string {
  const error = errors.find(e => e.id === errorId);
  if (!error) {
    return content;
  }

  const replaceText = replacement || error.suggestedText;
  const before = content.substring(0, error.position);
  const after = content.substring(error.position + error.length);
  return before + replaceText + after;
}

/**
 * 批量替换错误
 * @param content 原始文本
 * @param errorIds 要替换的错误ID列表
 * @param errors 错误列表
 * @returns 替换后的文本
 */
export function replaceErrors(
  content: string,
  errorIds: string[],
  errors: ProofreadError[]
): string {
  let result = content;
  // 从后往前替换，避免位置偏移
  const sortedErrors = errors
    .filter(e => errorIds.includes(e.id))
    .sort((a, b) => b.position - a.position);

  sortedErrors.forEach(error => {
    const before = result.substring(0, error.position);
    const after = result.substring(error.position + error.length);
    result = before + error.suggestedText + after;
  });

  return result;
}

