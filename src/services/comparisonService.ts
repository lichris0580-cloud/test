/**
 * 文档对比服务
 * 模拟文档对比功能，计算差异率
 */

export interface ComparisonResult {
  fileName: string;
  differenceRate: number;
  details?: string;
}

/**
 * 对比文档
 * @param originalFile 原始文档
 * @param comparisonFiles 对比文档列表
 * @param ignorePunctuation 是否忽略标点符号
 * @returns 对比结果列表
 */
export async function compareDocuments(
  originalFile: File,
  comparisonFiles: File[],
  ignorePunctuation: boolean = false
): Promise<ComparisonResult[]> {
  // 模拟对比延迟
  await new Promise(resolve => setTimeout(resolve, 2000));

  // 读取原始文档内容（模拟）
  const originalContent = await readFileContent(originalFile);
  const originalText = extractText(originalContent, ignorePunctuation);

  const results: ComparisonResult[] = [];

  // 依次对比每个文件
  for (let i = 0; i < comparisonFiles.length; i++) {
    const comparisonFile = comparisonFiles[i];
    
    // 模拟每个文件的对比延迟
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    // 读取对比文档内容（模拟）
    const comparisonContent = await readFileContent(comparisonFile);
    const comparisonText = extractText(comparisonContent, ignorePunctuation);

    // 计算差异率
    const differenceRate = calculateDifferenceRate(originalText, comparisonText);

    // 生成差异详情（模拟）
    const details = generateDifferenceDetails(differenceRate, originalFile.name, comparisonFile.name);

    results.push({
      fileName: comparisonFile.name,
      differenceRate,
      details
    });
  }

  return results;
}

/**
 * 读取文件内容（模拟）
 */
async function readFileContent(file: File): Promise<string> {
  // 模拟文件读取
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      // 这里只是模拟，实际应该解析文件内容
      // 对于真实场景，需要根据文件类型（docx, pdf等）进行解析
      const content = e.target?.result as string || '';
      resolve(content);
    };
    reader.onerror = () => {
      resolve('');
    };
    // 对于文本文件，直接读取
    if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      reader.readAsText(file);
    } else {
      // 对于其他文件类型，模拟内容
      setTimeout(() => {
        resolve(`模拟文档内容: ${file.name}`);
      }, 100);
    }
  });
}

/**
 * 提取文本内容（模拟）
 */
function extractText(content: string, ignorePunctuation: boolean): string {
  if (ignorePunctuation) {
    // 移除标点符号
    return content.replace(/[^\w\s]/g, '');
  }
  return content;
}

/**
 * 计算差异率
 * 使用简单的文本相似度算法（实际应该使用更复杂的算法，如编辑距离、语义相似度等）
 */
function calculateDifferenceRate(originalText: string, comparisonText: string): number {
  if (!originalText && !comparisonText) {
    return 0;
  }
  if (!originalText || !comparisonText) {
    return 100;
  }

  // 使用简单的字符级相似度计算
  const originalWords = originalText.split(/\s+/).filter(w => w.length > 0);
  const comparisonWords = comparisonText.split(/\s+/).filter(w => w.length > 0);

  if (originalWords.length === 0 && comparisonWords.length === 0) {
    return 0;
  }

  // 计算共同词汇
  const originalWordSet = new Set(originalWords);
  const comparisonWordSet = new Set(comparisonWords);
  
  let commonWords = 0;
  originalWordSet.forEach(word => {
    if (comparisonWordSet.has(word)) {
      commonWords++;
    }
  });

  // 计算差异率（基于词汇差异）
  const totalUniqueWords = new Set([...originalWords, ...comparisonWords]).size;
  const differenceRate = totalUniqueWords > 0 
    ? ((totalUniqueWords - commonWords * 2) / totalUniqueWords) * 100 
    : 0;

  // 添加一些随机性，使结果更真实
  const randomVariation = (Math.random() - 0.5) * 10;
  const finalRate = Math.max(0, Math.min(100, differenceRate + randomVariation));

  return Math.round(finalRate * 100) / 100;
}

/**
 * 生成差异详情（模拟）
 */
function generateDifferenceDetails(
  differenceRate: number,
  _originalFileName: string,
  _comparisonFileName: string
): string {
  if (differenceRate < 5) {
    return `文档内容高度相似，主要差异可能在于格式或细微的文字调整。`;
  } else if (differenceRate < 20) {
    return `文档内容较为相似，存在部分内容差异，建议仔细核对关键信息。`;
  } else if (differenceRate < 50) {
    return `文档内容存在明显差异，建议逐项对比重要章节和关键数据。`;
  } else {
    return `文档内容差异较大，可能涉及结构、内容或格式的显著变化，建议全面审查。`;
  }
}

/**
 * 差异项接口
 */
export interface DifferenceItem {
  id: string;
  type: 'added' | 'deleted' | 'modified';
  originalText: string;
  differenceText: string;
  position: number;
}

/**
 * 获取对比详情
 * @param originalFile 原始文档
 * @param comparisonFile 对比文档
 * @returns 差异项列表
 */
export async function getComparisonDetails(
  _originalFile: File,
  _comparisonFile: File
): Promise<DifferenceItem[]> {
  // 模拟加载延迟
  await new Promise(resolve => setTimeout(resolve, 1500));

  // 生成模拟的差异项
  const differences: DifferenceItem[] = [
    {
      id: 'diff-1',
      type: 'modified',
      originalText: '17%。',
      differenceText: '97%。-3-',
      position: 1
    },
    {
      id: 'diff-2',
      type: 'modified',
      originalText: '',
      differenceText: '',
      position: 2
    },
    {
      id: 'diff-3',
      type: 'modified',
      originalText: '',
      differenceText: '',
      position: 3
    },
    {
      id: 'diff-4',
      type: 'deleted',
      originalText: '某段被删除的内容',
      differenceText: '',
      position: 4
    },
    {
      id: 'diff-5',
      type: 'added',
      originalText: '',
      differenceText: '新增的内容段落',
      position: 5
    },
    {
      id: 'diff-6',
      type: 'modified',
      originalText: '"重形式轻实效"',
      differenceText: '"重形式轻实效"',
      position: 6
    },
    {
      id: 'diff-7',
      type: 'added',
      originalText: '',
      differenceText: '双评价机制',
      position: 7
    }
  ];

  // 生成更多模拟差异项（总共53个）
  for (let i = 8; i <= 53; i++) {
    const types: ('added' | 'deleted' | 'modified')[] = ['added', 'deleted', 'modified'];
    const randomType = types[Math.floor(Math.random() * types.length)];
    
    differences.push({
      id: `diff-${i}`,
      type: randomType,
      originalText: randomType === 'deleted' || randomType === 'modified' ? `原文内容 ${i}` : '',
      differenceText: randomType === 'added' || randomType === 'modified' ? `差异内容 ${i}` : '',
      position: i
    });
  }

  return differences;
}

