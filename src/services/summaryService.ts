import { SummaryResult, SummaryGenerationStatus, SummaryBasicInfo, SummaryKeyword, SummaryParagraph, TaskSuggestion } from '../types';

/**
 * 智能摘要服务 - 生成文档摘要
 * @param content 文档内容
 * @param onProgress 进度回调
 * @param signal 取消信号
 * @returns 摘要结果
 */
export async function generateSummary(
  content: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<{ result: SummaryResult; status: SummaryGenerationStatus; error?: string }> {
  // 模拟API调用延迟
  await new Promise(resolve => setTimeout(resolve, 500));

  if (!content || content.trim().length === 0) {
    return {
      result: {
        basicInfo: {},
        keywords: [],
        summaryParagraphs: [],
        taskSuggestions: []
      },
      status: 'error',
      error: '内容为空，无法生成摘要'
    };
  }

  // 模拟流式生成摘要内容
  const basicInfo: SummaryBasicInfo = {
    time: '2025年1月15日',
    subject: '宣传部',
    theme: '宣传工作建设年度会议',
    meetingTime: '2025年1月15日上午9:00',
    participants: ['宣传部', '办公室', '人事处', '财务处'],
    coreIssues: ['2025年宣传工作回顾', '当前形势与任务分析', '下一阶段工作重点']
  };

  const keywords: SummaryKeyword[] = [
    { text: '宣传工作', relevance: 0.95 },
    { text: '年度会议', relevance: 0.92 },
    { text: '党的二十大精神', relevance: 0.88 },
    { text: '意识形态', relevance: 0.85 },
    { text: '舆论引导', relevance: 0.82 },
    { text: '文明创建', relevance: 0.80 },
    { text: '队伍建设', relevance: 0.78 }
  ];

  const summaryParagraphs: SummaryParagraph[] = [
    {
      content: '本次会议旨在深入贯彻落实党的二十大精神，总结过去一年宣传工作的成效与经验，分析当前面临的新形势新任务，明确下一阶段工作重点。过去一年，宣传部在理论学习、舆论引导、文明创建、意识形态责任制落实和队伍建设等方面取得积极进展，但也存在新媒体传播力有待提升、基层宣传力量相对薄弱等短板。',
      position: 0,
      length: 130
    },
    {
      content: '当前，世界百年未有之大变局进入加速演进期，国际力量对比深刻调整，地缘政治冲突频发，全球治理体系面临重构，外部环境的不确定性、不稳定性显著上升。',
      position: 200,
      length: 70
    },
    {
      content: '与此同时，我国正处于全面建设社会主义现代化国家新征程的关键阶段，改革发展稳定任务艰巨繁重，社会思想观念多元多样多变。',
      // 这个段落没有position信息，将显示为正常文本
    },
    {
      content: '下一阶段工作重点包括：强化理论武装、提升舆论引导能力、深化文明创建、压实意识形态责任、加强队伍建设等五个方面。',
      position: 400,
      length: 60
    }
  ];

  const taskSuggestions: TaskSuggestion[] = [
    {
      id: 'task_1',
      taskTitle: '深化理论学习',
      taskContent: '持续深化党的创新理论学习，用习近平新时代中国特色社会主义思想凝心铸魂，通过中心组学习、专题研讨、线上培训等形式，推动党的二十大精神入脑入心。',
      documentNumber: '宣字〔2025〕001号'
    },
    {
      id: 'task_2',
      taskTitle: '提升舆论引导能力',
      taskContent: '围绕中心工作，加强主题策划，创新传播方式，提升主流媒体影响力，唱响时代主旋律。',
      documentNumber: '宣字〔2025〕002号'
    },
    {
      id: 'task_3',
      taskTitle: '加强队伍建设',
      taskContent: '优化人才结构，强化业务培训，打造一支政治过硬、本领高强、求实创新、能打胜仗的宣传思想工作队伍。',
      documentNumber: '宣字〔2025〕003号'
    }
  ];

  const result: SummaryResult = {
    basicInfo,
    keywords,
    summaryParagraphs,
    taskSuggestions
  };

  // 模拟流式输出摘要内容（用于显示生成过程）
  const summaryText = `基本要素：
时间：${basicInfo.time}
主体：${basicInfo.subject}
主题：${basicInfo.theme}

关键词：${keywords.map(k => k.text).join('、')}

摘要正文：
${summaryParagraphs.map(p => p.content).join('\n\n')}

督办任务建议：
${taskSuggestions.map((t, i) => `${i + 1}. ${t.taskTitle}：${t.taskContent}`).join('\n')}`;

  const words = summaryText.split('');
  let currentContent = '';

  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          result,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % 3 === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, 20));
      }
    }

    if (onProgress) {
      onProgress(currentContent);
    }

    return {
      result,
      status: 'completed'
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        result,
        status: 'stopped'
      };
    }
    
    return {
      result,
      status: 'error',
      error: error instanceof Error ? error.message : '生成摘要失败'
    };
  }
}

/**
 * 快捷追问 - 重新生成摘要
 */
export async function regenerateSummary(
  content: string,
  _instruction: string,
  onProgress?: (chunk: string) => void,
  signal?: AbortSignal
): Promise<{ result: SummaryResult; status: SummaryGenerationStatus; error?: string }> {
  // 基于指令重新生成摘要
  return generateSummary(content, onProgress, signal);
}

