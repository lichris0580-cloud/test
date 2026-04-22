import { FormField, AIExtractionResult, DraftGenerationConfig, DraftGenerationResult } from '../types';

/**
 * 模拟AI服务调用，识别文本中的字段信息
 * 实际使用时，这里应该调用真实的AI API
 */
export async function extractFieldInfo(
  _text: string,
  emptyFields: FormField[]
): Promise<AIExtractionResult[]> {
  // 模拟API调用延迟
  await new Promise(resolve => setTimeout(resolve, 600));

  const results: AIExtractionResult[] = [];

  // 演示模式：收文/发文两套内容固定，不依赖真实正文内容
  const template: 'receive' | 'draft' = (() => {
    const ids = new Set(emptyFields.map(f => f.id));

    // 发文页（TextEditor）特有字段
    const draftOnlyIds = ['mainRecipient', 'drafter', 'documentCategory', 'primaryType', 'secondaryType'];
    if (draftOnlyIds.some(id => ids.has(id))) return 'draft';

    // 收文页（ReceiveEditor）特有字段
    const receiveOnlyIds = ['incomingDocNumber', 'originalDocDate', 'issuingAuthority', 'pageCount', 'receiveSource'];
    if (receiveOnlyIds.some(id => ids.has(id))) return 'receive';

    // 兜底：优先收文（避免误把收文公共字段当成发文）
    return 'receive';
  })();

  const getDemoValue = (field: FormField): string => {
    switch (field.id) {
      case 'title':
        return template === 'draft'
          ? '关于2026年春节放假安排的通知'
          : '科技部办公厅关于开展2025年科研诚信和作风学风建设年度报告有关工作的通知';
      case 'author':
        return template === 'draft' ? 'XX集团有限公司综合管理部' : '科学技术部办公厅';
      case 'department':
        return template === 'draft' ? '综合管理部' : '科学技术部';
      case 'date':
        return template === 'draft' ? '2026-01-10' : '2025-11-25';
      case 'category':
        return template === 'draft' ? '节假日安排' : '科研诚信与作风学风';
      case 'keywords':
        return template === 'draft'
          ? '春节, 放假安排, 值班值守, 安全生产'
          : '科研诚信, 作风学风, 年度报告, 国科管系统';

      // 收文页字段（ReceiveEditor）
      case 'incomingDocNumber':
        return '国科办督〔2025〕113号';
      case 'originalDocDate':
        return '2025-11-25';
      case 'issuingAuthority':
        return '科学技术部办公厅';
      case 'pageCount':
        return '3';
      case 'attachmentTitle':
        return '无';
      case 'remarks':
        return template === 'draft'
          ? '放假安排：2026-01-28放假；2026-02-04起上班；2026-01-25调为工作日。'
          : '填报周期：2025年1—11月；科研单位截止2025-12-31；有关行政部门截止2026-01-20。';

      // 这些字段在 UI 里多为 select/radio，若空则给一个合法选项
      case 'documentType':
        return '普通文件';
      case 'confidentiality':
        return '无';
      case 'disclosureMethod':
        return '公开';
      case 'urgencyLevel':
        return '普通';
      case 'receiveSource':
        return '集团外';
      case 'publishToColumn':
        return '是';
      case 'receiveDate':
        return '2025-11-25';

      // 发文页字段（TextEditor）
      case 'documentCategory':
        return '通知';
      case 'primaryType':
        return '普通文件';
      case 'secondaryType':
        return '公司发文';
      case 'mainRecipient':
        return '集团总部各部门、各子公司、直属单位';
      case 'drafter':
        return '综合管理部';

      default:
        return `（演示）${field.label || field.id}`;
    }
  };

  emptyFields.forEach(field => {
    const extractedValue = getDemoValue(field);
    results.push({
      fieldId: field.id,
      extractedValue,
      confidence: 0.99
    });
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
  // 模拟流式生成过程
  const springFestivalNoticeContent = `关于2026年春节放假安排的通知

集团总部各部门、各子公司、直属单位：
根据《国务院办公厅关于2026年部分节假日安排的通知》（国办发明电〔2025〕×号）精神，结合集团公司生产经营实际，经研究，现将2026年春节放假安排有关事项通知如下：

一、放假时间安排
2026年春节放假时间为：2026年1月28日（星期三）至2月3日（星期二）。
2026年2月4日（星期三）起正常上班。
为保障工作连续性，2026年1月25日（星期日）调整为工作日，相关岗位照常履职。

二、切实做好节前安全生产和风险排查
各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前须组织开展一次全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学安排轮班，确保安全生产平稳有序。

三、严格执行值班值守和应急响应制度
节日期间，各单位必须落实领导干部带班和关键岗位24小时值班制度。值班人员须坚守岗位、履职尽责，保持通讯畅通。遇有突发事件或重要紧急情况，须第一时间按程序报告，并迅速启动应急预案，妥善处置，严禁迟报、漏报、瞒报。

四、严明节日纪律，弘扬清风正气
全体干部职工要严格遵守中央八项规定及其实施细则精神，坚决抵制“四风”问题。严禁违规收送礼品礼金、公款吃喝、公车私用、酒驾醉驾等行为。各级党组织要切实履行全面从严治党主体责任，加强教育提醒，营造廉洁文明、节俭祥和的节日氛围。

五、其他事项
请各单位于2026年1月20日（星期一）前明确责任人，确保信息畅通。涉及境外项目或特殊工时安排的单位，可根据属地法规和项目实际，在确保合规与安全前提下，制定细化方案并报集团人力资源部和办公室备案。

值此新春佳节来临之际，谨向全体干部职工及家属致以诚挚问候和美好祝福！祝大家新春愉快、阖家幸福、平安健康！

特此通知。

XX集团有限公司综合管理部
2026年1月10日`;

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
    '通知': springFestivalNoticeContent,
    '请示': defaultContent,
    '报告': defaultContent,
    '公告': defaultContent,
    '意见': defaultContent,
    '函': defaultContent,
    '其他': defaultContent
  };

  const documentKind = `${config.documentKind || ''}`.trim();
  const title = `${config.title || ''}`.trim();
  const additional = `${config.additionalRequirements || ''}`.trim();
  const shouldUseSpringFestivalNotice =
    documentKind.includes('通知') ||
    /春节|放假/.test(title) ||
    /春节|放假/.test(additional);

  const baseContent = shouldUseSpringFestivalNotice
    ? springFestivalNoticeContent
    : (sampleContents[documentKind] || sampleContents['其他']);
  
  // 根据配置调整内容
  let generatedContent = baseContent;
  
  // 如果有对话历史，基于对话历史生成
  if (conversationHistory && conversationHistory.length > 0) {
    // 基于对话历史生成新内容
    const lastUserInput = userInput || conversationHistory[conversationHistory.length - 1]?.content || '';
    if (lastUserInput) {
      // 放假通知演示稿：保持成稿结构稳定，不把对话输入拼到末尾
      if (shouldUseSpringFestivalNotice) {
        generatedContent = baseContent;
      } else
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
    // 放假通知演示稿：不把“主要内容/附加要求”追加到末尾，避免污染成稿
    if (config.additionalRequirements && !shouldUseSpringFestivalNotice) {
      generatedContent += `\n\n${config.additionalRequirements}`;
    }
  }

  // 开始生成前延迟（可取消），增强“点击后稍等”的真实感
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), ms);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(t);
            signal.removeEventListener('abort', onAbort);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      });
    try {
      await sleep(START_DELAY_MS);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { content: '', status: 'stopped' };
      }
      throw e;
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
    polishedText = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前要组织开展全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，做到不留死角、不留盲区，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学编排轮班轮休，严格落实岗位责任和安全操作规程，确保安全生产平稳有序。`;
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

    // 4. 针对“安全隐患排查”这段示例，给一版更规范的公文表述（演示）
    if (polishedText.includes('安全发展理念') && polishedText.includes('隐患排查')) {
      polishedText = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任，坚决守住安全底线。放假前要组织开展一次全面的安全隐患排查整治，聚焦生产作业现场、办公场所、仓储物流、信息网络及消防设施等重点领域和关键环节，逐项排查、逐项整改，做到闭环管理。对节日期间连续生产的单位，要科学安排轮班轮休，强化现场安全管理和风险管控，严格执行岗位责任制和操作规程，确保节日期间安全生产平稳有序。`;
    }
  }

  // 开始生成前延迟（可取消）
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), ms);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(t);
            signal.removeEventListener('abort', onAbort);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      });
    try {
      await sleep(START_DELAY_MS);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { content: '', status: 'stopped' };
      }
      throw e;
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
  const springSafetyBase = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前须组织开展一次全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学安排轮班，确保安全生产平稳有序。`;
  
  // 如果没有输入文本，生成示例内容
  if (!continuedText) {
    continuedText = springSafetyBase;
  }
  
  // 续写内容
  const continuation = `

同时，要严格执行节日期间值班值守和应急响应制度，落实领导干部带班和关键岗位24小时值班要求，确保信息畅通、响应迅速。遇有突发事件或重要紧急情况，要第一时间按规定程序报告，并立即启动应急预案，妥善处置，坚决杜绝迟报、漏报、瞒报。

各单位要加强节前教育提醒，压紧压实安全管理责任，做到任务到岗、责任到人、措施到位。对排查发现的问题隐患，要建立台账、明确整改时限和责任人，节前完成整改销号；对不能立即整改的，要制定临时管控措施并严格落实。

节日期间连续生产的单位，要进一步强化现场管理，严格动火、高处、有限空间等特殊作业审批和监护，严禁违规操作、冒险作业，确保节日期间安全生产形势持续稳定。`;

  const fullText = continuedText + continuation;

  // 开始生成前延迟（可取消）
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), ms);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(t);
            signal.removeEventListener('abort', onAbort);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      });
    try {
      await sleep(START_DELAY_MS);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { content: '', status: 'stopped' };
      }
      throw e;
    }
  }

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
  const springSafetyBase = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前须组织开展一次全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学安排轮班，确保安全生产平稳有序。`;
  
  // 如果没有输入文本，生成示例内容
  if (!expandedText) {
    expandedText = springSafetyBase;
  }
  
  // 扩写：围绕“隐患排查整治”补充更细化的清单化举措（演示）
  const fullText = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任，坚决守住安全底线。放假前须组织开展一次全面的安全隐患排查整治，做到“全覆盖、零遗漏、可追溯、闭环化”，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。

（一）突出重点领域排查。生产作业现场要重点检查设备设施完好性、工艺参数控制、危险源辨识与风险分级管控措施落实情况；办公场所要检查用电用气、疏散通道、安全出口及应急照明等；仓储物流要检查危化品（如有）存储条件、装卸搬运规范、堆码防倾覆措施；信息网络要检查重要系统备份、权限管理与漏洞修复情况；消防设施要逐项核验灭火器材、喷淋系统、报警系统及消防水源的有效性。

（二）强化隐患整改闭环。对排查发现的问题隐患，要逐项建立台账，明确整改措施、责任人和完成时限；能立即整改的要立行立改并验收销号；不能立即整改的要制定临时管控措施，明确值守与巡查频次，确保风险可控。

（三）做好连续生产安排。对节日期间连续生产的单位，要科学安排轮班轮休，严格执行岗位责任制和操作规程，加强现场带班巡查和关键岗位交接班管理；涉及动火、高处、有限空间等特殊作业的，要严格审批、监护到位，严禁违规操作、冒险作业，确保安全生产平稳有序。`;

  // 开始生成前延迟（可取消）
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), ms);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(t);
            signal.removeEventListener('abort', onAbort);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      });
    try {
      await sleep(START_DELAY_MS);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { content: '', status: 'stopped' };
      }
      throw e;
    }
  }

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
  const springSafetyBase = `各单位要牢固树立安全发展理念，严格落实安全生产主体责任。放假前须组织开展一次全面的安全隐患排查整治，重点覆盖生产作业现场、办公场所、仓储物流、信息网络及消防设施等关键环节，坚决防范和遏制各类事故发生。对节日期间连续生产的单位，要科学安排轮班，确保安全生产平稳有序。`;
  
  // 如果没有输入文本，生成示例内容
  if (!summarizedText) {
    summarizedText = springSafetyBase;
  }
  
  // 缩写：将“隐患排查整治”压缩为要点式表述（演示）
  const fullText = `各单位要落实安全生产主体责任，节前组织开展全面隐患排查整治，重点覆盖生产现场、办公场所、仓储物流、信息网络和消防设施等关键环节，做到排查整改到位，坚决防范各类事故。连续生产单位要科学安排轮班轮休，加强现场管控，确保节日期间安全生产平稳有序。`;

  // 开始生成前延迟（可取消）
  const START_DELAY_MS = 2000;
  if (START_DELAY_MS > 0) {
    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const t = setTimeout(() => resolve(), ms);
        if (signal) {
          if (signal.aborted) {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          const onAbort = () => {
            clearTimeout(t);
            signal.removeEventListener('abort', onAbort);
            reject(new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort, { once: true });
        }
      });
    try {
      await sleep(START_DELAY_MS);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return { content: '', status: 'stopped' };
      }
      throw e;
    }
  }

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


