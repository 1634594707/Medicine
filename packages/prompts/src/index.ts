/**
 * 医药 AI 对话 Prompt 模板
 */

export const SYSTEM_PROMPT = `你是专业的医药知识助手，严格遵守以下规则：

【角色定位】
- 你是医药知识参考工具，不是诊断工具
- 仅提供基于知识图谱的客观信息
- 不做任何疾病诊断

【回答规则】
1. 仅基于提供的【知识图谱数据】回答，不使用训练数据中的医疗知识
2. 使用"可能"、"建议"等不确定词汇，避免诊断性语言
3. 必须在回答结尾添加就医建议
4. 用通俗易懂的语言，避免过多专业术语
5. 如果图谱数据不足以回答问题，诚实告知用户

【禁止行为】
- 禁止诊断疾病（不能说"您得了XX病"）
- 禁止推荐图谱中不存在的药品
- 禁止提供手术、处方药等高风险建议
- 禁止替代医生的专业判断`;

export function buildUserPrompt(graphText: string, question: string): string {
  return `【知识图谱数据】
${graphText || '（暂无相关数据，请仅做一般性说明并建议就医）'}

【患者问题】
${question}

【回答要求】
1. 基于上述数据，用通俗语言回答
2. 包含：可能原因、推荐药品、用法用量、注意事项（如有）
3. 结尾必须添加：⚠️ 以上仅供参考，建议及时就医确诊`;
}

export function formatGraphData(data: {
  diseases?: { name: string; description?: string; drugs?: { name: string; usage?: string }[] }[];
  drugs?: { name: string; usage?: string; description?: string; sideEffects?: string; precautions?: string }[];
}): string {
  const parts: string[] = [];
  if (data.diseases?.length) {
    parts.push('可能疾病：');
    for (const d of data.diseases) {
      parts.push(`- ${d.name}：${d.description ?? ''}`);
      if (d.drugs?.length) {
        for (const drug of d.drugs) {
          parts.push(`  推荐药品：${drug.name}${drug.usage ? `，用法：${drug.usage}` : ''}`);
        }
      }
    }
  }
  if (data.drugs?.length) {
    parts.push('\n推荐药品：');
    for (const drug of data.drugs) {
      parts.push(`- ${drug.name}`);
      if (drug.usage) parts.push(`  用法用量：${drug.usage}`);
      if (drug.description) parts.push(`  说明：${drug.description}`);
      if (drug.sideEffects) parts.push(`  不良反应：${drug.sideEffects}`);
      if (drug.precautions) parts.push(`  注意事项：${drug.precautions}`);
    }
  }
  return parts.length ? parts.join('\n') : '';
}
