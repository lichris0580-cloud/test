import { UploadedFile } from '../types';

/**
 * 附件检查结果
 */
export interface AttachmentCheckResult {
  passed: boolean;
  issues: AttachmentIssue[];
}

/**
 * 附件问题
 */
export interface AttachmentIssue {
  type: 'count_mismatch' | 'file_corrupted' | 'file_encrypted' | 'file_not_found';
  message: string;
  fileName?: string;
  details?: string;
}

/**
 * 从正文内容中提取附件数量
 */
function extractAttachmentCountFromContent(content: string): number {
  // 匹配常见的附件提及模式
  const patterns = [
    /附件[：:]\s*(\d+)/g,
    /共\s*(\d+)\s*个附件/g,
    /附件\s*(\d+)/g,
    /详见附件[（(](\d+)[）)]/g,
  ];

  let maxCount = 0;
  patterns.forEach(pattern => {
    const matches = content.matchAll(pattern);
    for (const match of matches) {
      const count = parseInt(match[1], 10);
      if (count > maxCount) {
        maxCount = count;
      }
    }
  });

  return maxCount;
}

/**
 * 检查附件文件是否可正常解析
 */
async function checkFileIntegrity(file: UploadedFile): Promise<{ valid: boolean; issue?: AttachmentIssue }> {
  // 模拟文件检查延迟
  await new Promise(resolve => setTimeout(resolve, 300));

  // 模拟检查逻辑：随机生成一些文件问题（用于测试）
  const random = Math.random();
  
  if (random < 0.1) {
    // 10% 概率文件损坏
    return {
      valid: false,
      issue: {
        type: 'file_corrupted',
        message: `附件'${file.name}'无法打开，请检查文件是否加密或损坏`,
        fileName: file.name,
        details: '文件格式错误或文件已损坏'
      }
    };
  } else if (random < 0.15) {
    // 5% 概率文件加密
    return {
      valid: false,
      issue: {
        type: 'file_encrypted',
        message: `附件'${file.name}'已加密，无法解析`,
        fileName: file.name,
        details: '文件需要密码才能打开'
      }
    };
  }

  return { valid: true };
}

/**
 * 执行附件一致性检查
 */
export async function checkAttachmentConsistency(
  bodyContent: string,
  _bodyFiles: UploadedFile[],
  attachmentFiles: UploadedFile[]
): Promise<AttachmentCheckResult> {
  const issues: AttachmentIssue[] = [];

  // 1. 从正文中提取附件数量
  const expectedCount = extractAttachmentCountFromContent(bodyContent);
  
  // 2. 检查附件数量是否一致
  if (expectedCount > 0 && attachmentFiles.length !== expectedCount) {
    issues.push({
      type: 'count_mismatch',
      message: `正文提及${expectedCount}个附件，但实际只上传了${attachmentFiles.length}个附件`,
      details: `期望数量：${expectedCount}，实际上传：${attachmentFiles.length}`
    });
  }

  // 3. 检查每个附件文件是否可正常解析
  for (const file of attachmentFiles) {
    const checkResult = await checkFileIntegrity(file);
    if (!checkResult.valid && checkResult.issue) {
      issues.push(checkResult.issue);
    }
  }

  return {
    passed: issues.length === 0,
    issues
  };
}


