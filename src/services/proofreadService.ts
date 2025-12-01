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
  const text = content;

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

