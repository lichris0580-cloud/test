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

  // 模拟流式生成摘要内容（演示数据）
  const basicInfo: SummaryBasicInfo = {
    time: '2025年11月25日',
    subject: '科学技术部办公厅',
    theme: '开展2025年科研诚信和作风学风建设年度报告工作',
    participants: [
      '科研诚信建设联席会议有关成员单位',
      '各省（自治区、直辖市）科技厅（委、局）',
      '新疆生产建设兵团科技局',
      '有关科研单位'
    ],
    coreIssues: [
      '年度报告主体与内容',
      '线上填报方式（国科管系统）',
      '填报周期与截止时间',
      '组织实施与结果运用'
    ]
  };

  const keywords: SummaryKeyword[] = [
    { text: '科研诚信', relevance: 0.95 },
    { text: '作风学风', relevance: 0.92 },
    { text: '年度报告', relevance: 0.90 },
    { text: '国科管系统', relevance: 0.86 },
    { text: '监督评估', relevance: 0.82 },
    { text: '科技伦理', relevance: 0.80 },
    { text: '结果运用', relevance: 0.78 }
  ];

  const summaryParagraphs: SummaryParagraph[] = [
    {
      content: '本通知明确科技部建立科研诚信和作风学风建设年度报告制度，组织开展2025年度科研诚信和作风学风建设年度报告工作。年度报告以国家有关法律法规和政策制度为依据，围绕机构设置与职责、制度建设与管理、培训与宣传、违规行为自查等内容形成报告。',
      position: 0,
      length: 150
    },
    {
      content: '报告主体包括科研单位和有关行政部门。科研单位涵盖联席会议成员单位直属科研单位、各省（区、市）及兵团所属科研单位，以及承担国家科技计划（专项、基金等）项目及课题的单位；有关行政部门包括联席会议成员单位及地方科技行政部门。',
      position: 180,
      length: 160
    },
    {
      content: '年度报告采用线上填报方式，嵌入国科管系统公共服务平台。单位管理员账号登录进入“监督评估—科研诚信和作风学风年度报告”栏目填报，系统自动合成报告文本；已有账号信息可自动导入，未发生变化内容本年度无需重复填报。',
      position: 380,
      length: 150
    },
    {
      content: '填报周期为2025年1—11月。科研单位填报截止时间为2025年12月31日，有关行政部门报送截止时间为2026年1月20日。未按要求提交或科研诚信建设不力的单位将被列为重点监督检查对象；对年度报告弄虚作假的，将依法依规严肃处理。',
      position: 560,
      length: 160
    }
  ];

  const taskSuggestions: TaskSuggestion[] = [
    {
      id: 'task_1',
      taskTitle: '按时完成年度报告填报',
      taskContent: '科研单位在2025年12月31日前完成线上填报；有关行政部门在2026年1月20日前完成汇总报送，确保应报尽报。',
      documentNumber: '国科办督〔2025〕113号'
    },
    {
      id: 'task_2',
      taskTitle: '加强组织领导与督促指导',
      taskContent: '各有关部门和地方科技行政部门加强组织部署与督促指导，分析总结本系统、本地区建设成效，针对问题提出改进举措，落实管理监督责任。',
      documentNumber: '国科办督〔2025〕113号'
    },
    {
      id: 'task_3',
      taskTitle: '落实主体责任并强化结果运用',
      taskContent: '科研单位对年度报告真实性、完整性、准确性负责；将年度报告作为监测评估依据，强化抽查与监督检查，对弄虚作假依法依规严肃处理。',
      documentNumber: '国科办督〔2025〕113号'
    }
  ];

  const result: SummaryResult = {
    basicInfo,
    keywords,
    summaryParagraphs,
    taskSuggestions
  };

  // 生成启动延迟（演示用）：让“生成中”状态先展示一会儿
  // 支持取消：若用户停止生成，这里会立即退出
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const startedAt = Date.now();
    while (Date.now() - startedAt < START_DELAY_MS) {
      if (signal?.aborted) {
        return {
          result,
          status: 'stopped'
        };
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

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
  // 流式输出节奏（演示用）：数值越大越慢
  const STREAM_EVERY_N_CHARS = 6;
  const STREAM_DELAY_MS = 45;

  try {
    for (let i = 0; i < words.length; i++) {
      if (signal?.aborted) {
        return {
          result,
          status: 'stopped'
        };
      }

      currentContent += words[i];
      
      if (i % STREAM_EVERY_N_CHARS === 0 && onProgress) {
        onProgress(currentContent);
        await new Promise(resolve => setTimeout(resolve, STREAM_DELAY_MS));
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

