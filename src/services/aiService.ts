import { FormField, AIExtractionResult, DraftGenerationConfig, DraftGenerationResult, DraftGenerationStatus } from '../types';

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
 * 智能拟稿 - 生成文档内容
 * 实际使用时，这里应该调用真实的AI API
 */
export async function generateDraft(
  config: DraftGenerationConfig,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal,
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [],
  userInput?: string
): Promise<DraftGenerationResult> {
  // 模拟流式生成过程 - 所有类型都使用相同的内容
  const defaultContent = `宣传部工作建设年度会议材料

一、会议背景
为深入贯彻落实党的二十大精神，进一步加强和改进新时代宣传思想工作，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点，特召开本次宣传部工作建设年度会议。

二、2025年宣传工作回顾
过去一年，宣传部坚持以党的创新理论武装头脑、指导实践、推动工作，在多个方面取得积极进展：

一是理论学习持续深化，通过中心组学习、专题研讨、线上培训等形式，推动党的二十大精神入脑入心；

二是舆论引导有力有效，围绕重大主题、重要节点策划系列宣传报道，主流舆论阵地不断巩固；

三是文明创建扎实推进，广泛开展群众性精神文明创建活动，社会文明程度稳步提升；

四是意识形态责任制全面落实，舆情监测与风险研判机制不断完善，牢牢守住安全底线；

五是宣传队伍能力不断增强，通过业务培训、岗位练兵等方式，提升专业化水平。

同时，也清醒认识到工作中仍存在短板，如新媒体传播力有待提升、基层宣传力量相对薄弱、内容创新不足等问题，需在今后工作中着力破解。

三、当前形势与任务分析
当前，世界百年未有之大变局进入加速演进期，国际力量对比深刻调整，地缘政治冲突频发，全球治理体系面临重构，外部环境的不确定性、不稳定性显著上升。与此同时，我国正处于全面建设社会主义现代化国家新征程的关键阶段，改革发展稳定任务艰巨繁重，社会思想观念多元多样多变，意识形态领域的斗争呈现出隐蔽性更强、渗透性更深、手段更趋技术化的新特点。

面对新形势新任务，宣传工作必须与时俱进，主动适应媒体格局、舆论生态、传播方式的深刻变化，不断增强工作的针对性、实效性和吸引力、感染力。要坚持以人民为中心的工作导向，把服务群众同教育引导群众结合起来，把满足需求同提高素养结合起来，多宣传报道人民群众的伟大奋斗和火热生活，多宣传报道人民群众中涌现出来的先进典型和感人事迹，丰富人民精神世界，增强人民精神力量，满足人民精神需求。

四、下一阶段工作重点
（一）持续深化理论武装。要把学习贯彻习近平新时代中国特色社会主义思想作为首要政治任务，坚持读原著、学原文、悟原理，做到学思用贯通、知信行统一。要创新学习方式方法，运用好"学习强国"等平台，开展形式多样的学习活动，推动理论学习往深里走、往实里走、往心里走。

（二）加强舆论引导能力。要围绕中心、服务大局，精心策划重大主题宣传，讲好中国故事，传播好中国声音。要加强网络舆论引导，及时回应社会关切，有效化解负面舆情，营造积极向上的舆论氛围。

（三）推进文明创建活动。要深入开展社会主义核心价值观宣传教育，广泛开展群众性精神文明创建活动，不断提升社会文明程度。要注重典型选树和宣传，用榜样的力量感召人、鼓舞人、带动人。

（四）强化意识形态工作。要严格落实意识形态工作责任制，加强阵地管理，确保各类意识形态阵地可管可控。要建立健全舆情监测预警机制，及时发现和处置苗头性、倾向性问题，牢牢掌握意识形态工作领导权、管理权、话语权。

（五）提升队伍能力素质。要加强宣传思想工作队伍建设，通过培训、交流、实践等多种方式，不断提升队伍的政治素质、业务能力和工作水平。要关心关爱宣传干部，为他们开展工作创造良好条件。

五、工作要求
全体宣传干部要进一步提高政治站位，增强"四个意识"、坚定"四个自信"、做到"两个维护"，自觉承担起举旗帜、聚民心、育新人、兴文化、展形象的使命任务。要发扬斗争精神，增强斗争本领，在重大原则问题上立场坚定、旗帜鲜明。要改进工作作风，深入基层、深入群众，了解真实情况，解决实际问题。要创新工作方法，适应新形势新要求，不断提升宣传工作的质量和水平。

让我们以更加饱满的热情、更加务实的作风、更加有力的举措，推动宣传思想工作再上新台阶，为全面建设社会主义现代化国家、实现中华民族伟大复兴的中国梦提供坚强思想保证和强大精神力量。`;

  const sampleContents: Record<string, string> = {
    '决定': defaultContent,
    '会议纪要': defaultContent,
    '通知': defaultContent,
    '报告': defaultContent,
    '公告': defaultContent,
    '意见': defaultContent,
    '函': defaultContent,
    '其他': defaultContent
  };

  const baseContent = sampleContents[config.documentType] || sampleContents['其他'];
  
  // 根据配置调整内容
  let generatedContent = baseContent;
  
  // 如果有对话历史，基于对话历史生成
  if (conversationHistory && conversationHistory.length > 0) {
    // 基于对话历史生成新内容
    const lastUserInput = userInput || conversationHistory[conversationHistory.length - 1]?.content || '';
    if (lastUserInput) {
      // 根据用户输入调整内容
      if (lastUserInput.includes('更详细') || lastUserInput.includes('扩展') || lastUserInput.includes('补充')) {
        generatedContent = baseContent + '\n\n' + '（根据您的要求，以下是更详细的内容：）\n\n' + baseContent.split('。').join('。详细说明如下：\n\n');
      } else if (lastUserInput.includes('简短') || lastUserInput.includes('精简') || lastUserInput.includes('简化')) {
        generatedContent = baseContent.split('。').slice(0, 2).join('。') + '。';
      } else if (lastUserInput.includes('正式') || lastUserInput.includes('严肃')) {
        generatedContent = '经研究决定，' + baseContent;
      } else {
        generatedContent = baseContent + '\n\n（根据您的要求进行调整：）\n\n' + lastUserInput;
      }
    }
  } else {
    // 首次生成，使用原始配置
    if (config.additionalRequirements) {
      generatedContent += `\n\n${config.additionalRequirements}`;
    }
  }

  // 模拟流式输出
  const words = generatedContent.split('');
  let currentContent = '';
  
  try {
    for (let i = 0; i < words.length; i++) {
      // 检查是否被中止
      if (signal?.aborted) {
        return {
          content: currentContent,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      // 每5个字符触发一次进度回调，让输出更流畅
      if (i % 5 === 0 && onProgress) {
        onProgress(currentContent);
        // 模拟网络延迟，让用户能看到流式输出效果
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    }

    // 最终触发一次完整内容回调
    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      content: currentContent,
      status: 'completed'
    };
  } catch (error) {
    // 检查是否是中止错误
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        content: currentContent,
        status: 'stopped'
      };
    }
    
    return {
      content: currentContent,
      status: 'error',
      error: error instanceof Error ? error.message : '生成失败'
    };
  }
}

/**
 * 智能润色 - 优化文本内容
 * 实际使用时，这里应该调用真实的AI API
 */
export async function polishText(
  text: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<DraftGenerationResult> {
  // 模拟润色处理
  // 实际应该调用AI API进行文本润色
  // 这里模拟：对文本进行优化，使其更加流畅、专业和规范
  
  let polishedText = text.trim();
  
  // 如果没有输入文本，生成示例内容
  if (!polishedText) {
    polishedText = `为深入贯彻落实党的二十大精神，进一步加强和改进新时代宣传思想工作，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点，特召开本次宣传部工作建设年度会议。

过去一年，宣传部坚持以党的创新理论武装头脑、指导实践、推动工作，在多个方面取得积极进展：一是理论学习持续深化，通过中心组学习、专题研讨、线上培训等形式，推动党的二十大精神入脑入心；二是舆论引导有力有效，围绕重大主题、重要节点策划系列宣传报道，主流舆论阵地不断巩固；三是文明创建扎实推进，广泛开展群众性精神文明创建活动，社会文明程度稳步提升。

当前，世界百年未有之大变局进入加速演进期，国际力量对比深刻调整，地缘政治冲突频发，全球治理体系面临重构，外部环境的不确定性、不稳定性显著上升。面对新形势新任务，宣传工作必须与时俱进，主动适应媒体格局、舆论生态、传播方式的深刻变化，不断增强工作的针对性、实效性和吸引力、感染力。`;
  } else {
    // 对现有文本进行润色优化
    // 1. 规范化标点符号
    polishedText = polishedText
      .replace(/\s+/g, ' ') // 规范化空格
      .replace(/，\s*/g, '，') // 规范化中文逗号
      .replace(/。\s*/g, '。') // 规范化中文句号
      .replace(/\n\s*\n\s*\n+/g, '\n\n') // 规范化换行
      .trim();
    
    // 2. 优化段落结构
    const paragraphs = polishedText.split(/\n\n+/);
    polishedText = paragraphs
      .map(para => {
        let p = para.trim();
        // 确保段落以句号结尾
        if (p && !p.match(/[。！？]$/)) {
          p += '。';
        }
        return p;
      })
      .filter(para => para.length > 0)
      .join('\n\n');
    
    // 3. 如果文本较短，添加优化说明
    if (polishedText.length < 50) {
      polishedText = `（润色优化后的内容：）\n\n${polishedText}\n\n（已对文本进行优化，使表达更加流畅、规范和专业。）`;
    }
  }

  // 模拟流式输出
  const words = polishedText.split('');
  let currentContent = '';
  
  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          content: currentContent,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % 5 === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    }

    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      content: currentContent,
      status: 'completed'
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        content: currentContent,
        status: 'stopped'
      };
    }
    
    return {
      content: currentContent,
      status: 'error',
      error: error instanceof Error ? error.message : '润色失败'
    };
  }
}

/**
 * 智能续写 - 继续完成文本
 * 实际使用时，这里应该调用真实的AI API
 */
export async function continueText(
  text: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<DraftGenerationResult> {
  // 模拟续写处理
  let continuedText = text.trim();
  
  // 如果没有输入文本，生成示例内容
  if (!continuedText) {
    continuedText = `为深入贯彻落实党的二十大精神，进一步加强和改进新时代宣传思想工作，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点，特召开本次宣传部工作建设年度会议。`;
  }
  
  // 续写内容
  const continuation = `

四、工作保障措施
为确保各项工作任务落到实处、取得实效，需要从以下几个方面提供有力保障：

（一）加强组织领导。成立专项工作领导小组，明确责任分工，建立工作台账，定期调度推进，确保各项工作有人抓、有人管、有人负责。

（二）完善工作机制。建立健全工作协调机制、信息共享机制、督查督办机制，形成工作合力，提高工作效率。

（三）强化资源保障。加大资金投入，完善基础设施，配备必要设备，为工作开展提供坚实的物质基础。

（四）加强队伍建设。通过培训、交流、实践等多种方式，不断提升队伍的政治素质、业务能力和工作水平，打造一支政治强、业务精、作风正的高素质队伍。

五、工作要求
全体同志要进一步提高政治站位，增强"四个意识"、坚定"四个自信"、做到"两个维护"，自觉承担起举旗帜、聚民心、育新人、兴文化、展形象的使命任务。要发扬斗争精神，增强斗争本领，在重大原则问题上立场坚定、旗帜鲜明。要改进工作作风，深入基层、深入群众，了解真实情况，解决实际问题。要创新工作方法，适应新形势新要求，不断提升宣传工作的质量和水平。

让我们以更加饱满的热情、更加务实的作风、更加有力的举措，推动宣传思想工作再上新台阶，为全面建设社会主义现代化国家、实现中华民族伟大复兴的中国梦提供坚强思想保证和强大精神力量。`;

  const fullText = continuedText + continuation;

  // 模拟流式输出
  const words = fullText.split('');
  let currentContent = '';
  
  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          content: currentContent,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % 5 === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    }

    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      content: currentContent,
      status: 'completed'
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        content: currentContent,
        status: 'stopped'
      };
    }
    
    return {
      content: currentContent,
      status: 'error',
      error: error instanceof Error ? error.message : '续写失败'
    };
  }
}

/**
 * 智能扩写 - 扩展文本内容
 * 实际使用时，这里应该调用真实的AI API
 */
export async function expandText(
  text: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<DraftGenerationResult> {
  // 模拟扩写处理
  let expandedText = text.trim();
  
  // 如果没有输入文本，生成示例内容
  if (!expandedText) {
    expandedText = `为深入贯彻落实党的二十大精神，进一步加强和改进新时代宣传思想工作，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点，特召开本次宣传部工作建设年度会议。`;
  }
  
  // 扩写：在每个段落后添加详细说明
  const paragraphs = expandedText.split(/\n\n+/);
  const expandedParagraphs = paragraphs.map(para => {
    if (!para.trim()) return para;
    
    // 为每个段落添加详细说明
    return `${para.trim()}\n\n（详细说明：${para.trim()}这一工作内容具有重要意义，需要我们从多个维度进行深入理解和把握。首先，要准确把握其核心要义和基本要求，确保工作方向正确；其次，要结合实际制定具体实施方案，确保工作措施可行；再次，要建立健全工作机制，确保工作推进有序；最后，要加强督促检查，确保工作落实到位。通过以上措施，我们能够更好地完成各项工作任务，取得预期的工作成效。）`;
  });
  
  const fullText = expandedParagraphs.join('\n\n');

  // 模拟流式输出
  const words = fullText.split('');
  let currentContent = '';
  
  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          content: currentContent,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % 5 === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    }

    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      content: currentContent,
      status: 'completed'
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        content: currentContent,
        status: 'stopped'
      };
    }
    
    return {
      content: currentContent,
      status: 'error',
      error: error instanceof Error ? error.message : '扩写失败'
    };
  }
}

/**
 * 智能缩写 - 精简文本内容
 * 实际使用时，这里应该调用真实的AI API
 */
export async function summarizeText(
  text: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<DraftGenerationResult> {
  // 模拟缩写处理
  let summarizedText = text.trim();
  
  // 如果没有输入文本，生成示例内容
  if (!summarizedText) {
    summarizedText = `为深入贯彻落实党的二十大精神，进一步加强和改进新时代宣传思想工作，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点，特召开本次宣传部工作建设年度会议。`;
  }
  
  // 缩写：提取关键信息，精简表达
  const sentences = summarizedText.split(/[。！？]/);
  const keySentences = sentences
    .filter(s => s.trim().length > 10) // 过滤太短的句子
    .slice(0, Math.ceil(sentences.length * 0.4)) // 保留约40%的关键句子
    .map(s => s.trim() + '。');
  
  const fullText = keySentences.join('\n\n') || summarizedText.substring(0, Math.min(200, summarizedText.length)) + '...';

  // 模拟流式输出
  const words = fullText.split('');
  let currentContent = '';
  
  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          content: currentContent,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % 5 === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, 30));
      }
    }

    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      content: currentContent,
      status: 'completed'
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        content: currentContent,
        status: 'stopped'
      };
    }
    
    return {
      content: currentContent,
      status: 'error',
      error: error instanceof Error ? error.message : '缩写失败'
    };
  }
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
 * 
 * export async function generateDraft(
 *   config: DraftGenerationConfig,
 *   onProgress?: (chunk: string) => void,
 *   signal?: AbortSignal
 * ): Promise<DraftGenerationResult> {
 *   const response = await fetch('/api/ai/generate-draft', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(config),
 *     signal
 *   });
 *   
 *   const reader = response.body?.getReader();
 *   const decoder = new TextDecoder();
 *   let content = '';
 *   
 *   while (reader) {
 *     const { done, value } = await reader.read();
 *     if (done) break;
 *     
 *     const chunk = decoder.decode(value);
 *     content += chunk;
 *     onProgress?.(content);
 *   }
 *   
 *   return { content, status: 'completed' };
 * }
 */


