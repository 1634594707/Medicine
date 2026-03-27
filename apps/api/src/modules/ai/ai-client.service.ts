import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type AIModel = 'deepseek' | 'kimi';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class AIClientService {
  private readonly deepseekUrl = 'https://api.deepseek.com/v1/chat/completions';
  private readonly kimiUrl = 'https://api.moonshot.cn/v1/chat/completions';

  constructor(private config: ConfigService) {}

  selectModel(question: string, contextLength: number): AIModel {
    if (question.length > 200) return 'kimi';
    const complexKeywords = ['报告', '检查结果', '多种药物', '复杂病史', '体检'];
    if (complexKeywords.some((kw) => question.includes(kw))) return 'kimi';
    if (contextLength > 5000) return 'kimi';
    return 'deepseek';
  }

  async generate(
    messages: ChatMessage[],
    options?: { model?: AIModel; stream?: boolean },
  ): Promise<string> {
    let model = options?.model ?? this.selectModel(
      messages.find((m) => m.role === 'user')?.content ?? '',
      JSON.stringify(messages).length,
    );
    const hasDeepSeek = !!this.config.get('DEEPSEEK_API_KEY');
    const hasKimi = !!this.config.get('KIMI_API_KEY');
    if (model === 'kimi' && !hasKimi && hasDeepSeek) model = 'deepseek';
    if (model === 'deepseek' && !hasDeepSeek && hasKimi) model = 'kimi';
    const useDeepSeek = model === 'deepseek';
    const apiKey = useDeepSeek
      ? this.config.get('DEEPSEEK_API_KEY')
      : this.config.get('KIMI_API_KEY');
    const url = useDeepSeek ? this.deepseekUrl : this.kimiUrl;
    const apiModel = useDeepSeek ? 'deepseek-chat' : 'moonshot-v1-8k';

    if (!apiKey) {
      throw new Error(`缺少 ${useDeepSeek ? 'DEEPSEEK' : 'KIMI'}_API_KEY 环境变量`);
    }

    const body = {
      model: apiModel,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: 0.7,
      max_tokens: 2000,
      stream: options?.stream ?? false,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AI API 错误: ${res.status} ${err}`);
    }

    if (options?.stream) {
      return this.streamToText(res);
    }

    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return json.choices?.[0]?.message?.content ?? '';
  }

  private async streamToText(res: Response): Promise<string> {
    const reader = res.body?.getReader();
    if (!reader) throw new Error('无法读取流');
    const decoder = new TextDecoder();
    let text = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split('\n')) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) text += content;
          } catch {
            // 忽略解析错误
          }
        }
      }
    }
    return text;
  }
}
