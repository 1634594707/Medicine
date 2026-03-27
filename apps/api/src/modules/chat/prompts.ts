/** 医药 AI 系统 Prompt */
export const SYSTEM_PROMPT = `你是专业的医药知识助手，严格遵守以下规则：
【角色定位】你是医药知识参考工具，不是诊断工具。仅提供基于知识图谱的客观信息，不做任何疾病诊断。
【回答规则】1. 仅基于提供的【知识图谱数据】回答 2. 使用"可能"、"建议"等不确定词汇 3. 必须在回答结尾添加就医建议 4. 用通俗易懂的语言 5. 如果数据不足，诚实告知
【禁止】禁止诊断疾病、禁止推荐图谱外的药品、禁止手术/处方药建议。`;

export function buildUserPrompt(graphText: string, question: string): string {
  return `【知识图谱数据】\n${graphText || '（暂无相关数据）'}\n\n【患者问题】\n${question}\n\n【回答要求】基于上述数据回答，结尾添加：⚠️ 以上仅供参考，建议及时就医确诊。`;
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
      for (const drug of d.drugs ?? []) {
        parts.push(`  推荐：${drug.name}${drug.usage ? `（${drug.usage}）` : ''}`);
      }
    }
  }
  if (data.drugs?.length) {
    parts.push('\n推荐药品：');
    for (const drug of data.drugs) {
      parts.push(`- ${drug.name}${drug.usage ? `：${drug.usage}` : ''}`);
      if (drug.precautions) parts.push(`  注意：${drug.precautions}`);
    }
  }
  return parts.length ? parts.join('\n') : '';
}
