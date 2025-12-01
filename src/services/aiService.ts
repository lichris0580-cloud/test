import { FormField, AIExtractionResult } from '../types';

/**
 * 模拟AI服务调用，识别文本中的字段信息
 * 实际使用时，这里应该调用真实的AI API
 */
export async function extractFieldInfo(
  text: string,
  emptyFields: FormField[]
): Promise<AIExtractionResult[]> {
  // 模拟API调用延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  const results: AIExtractionResult[] = [];

  // 简单的规则匹配示例（实际应该使用AI模型）
  emptyFields.forEach(field => {
    let extractedValue: string | null = null;
    let confidence = 0;

    switch (field.id) {
      case 'title':
        // 匹配标题：通常在第一行或包含"标题"、"题目"等关键词
        const titleMatch = text.match(/(?:标题|题目)[：:]\s*(.+)/i) || 
                          text.match(/^(.{2,50})$/m);
        if (titleMatch) {
          extractedValue = titleMatch[1].trim();
          confidence = 0.8;
        }
        break;

      case 'author':
        // 匹配作者：包含"作者"、"撰写人"等
        const authorMatch = text.match(/(?:作者|撰写人|起草人)[：:]\s*(.+)/i) ||
                           text.match(/^(.+?)\s*(?:撰写|起草)/i);
        if (authorMatch) {
          extractedValue = authorMatch[1].trim();
          confidence = 0.75;
        }
        break;

      case 'department':
        // 匹配部门
        const deptMatch = text.match(/(?:部门|单位|机构)[：:]\s*(.+)/i);
        if (deptMatch) {
          extractedValue = deptMatch[1].trim();
          confidence = 0.7;
        }
        break;

      case 'date':
        // 匹配日期：YYYY-MM-DD, YYYY/MM/DD, 或中文日期格式
        const dateMatch = text.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2}[日]?)/) ||
                         text.match(/(?:日期|时间)[：:]\s*(\d{4}[-/年]\d{1,2}[-/月]\d{1,2}[日]?)/i);
        if (dateMatch) {
          extractedValue = dateMatch[1].trim();
          confidence = 0.85;
        }
        break;

      case 'category':
        // 匹配分类
        const categoryMatch = text.match(/(?:分类|类别|类型)[：:]\s*(.+)/i);
        if (categoryMatch) {
          extractedValue = categoryMatch[1].trim();
          confidence = 0.7;
        }
        break;

      case 'keywords':
        // 匹配关键词
        const keywordsMatch = text.match(/(?:关键词|关键字)[：:]\s*(.+)/i);
        if (keywordsMatch) {
          extractedValue = keywordsMatch[1].trim();
          confidence = 0.75;
        }
        break;
    }

    if (extractedValue && confidence > 0.6) {
      results.push({
        fieldId: field.id,
        extractedValue,
        confidence
      });
    }
  });

  return results;
}

/**
 * 检测文本语言
 * 实际使用时，这里应该调用真实的AI API
 */
export async function detectLanguage(text: string): Promise<{ isEnglish: boolean; language: string }> {
  // 模拟API调用延迟（增加等待时间，更符合实际场景）
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // 简单的语言检测逻辑（实际应该使用AI模型）
  // 检查是否包含大量英文字符
  const englishPattern = /[a-zA-Z]/g;
  const chinesePattern = /[\u4e00-\u9fa5]/g;
  
  const englishMatches = text.match(englishPattern) || [];
  const chineseMatches = text.match(chinesePattern) || [];
  
  // 如果英文字符数量明显多于中文字符，判断为英文
  const isEnglish = englishMatches.length > chineseMatches.length * 2 && englishMatches.length > 50;
  
  return {
    isEnglish,
    language: isEnglish ? 'en' : 'zh'
  };
}

/**
 * 实际项目中，这里应该调用真实的AI API
 * 例如：
 * 
 * export async function extractFieldInfo(
 *   text: string,
 *   emptyFields: FormField[]
 * ): Promise<AIExtractionResult[]> {
 *   const response = await fetch('/api/ai/extract', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({
 *       text,
 *       fields: emptyFields.map(f => ({ id: f.id, label: f.label }))
 *     })
 *   });
 *   return response.json();
 * }
 */


