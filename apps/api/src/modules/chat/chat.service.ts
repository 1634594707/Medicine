import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AIClientService, AIModel } from '../ai/ai-client.service';
import { RagService, RAGContext } from './rag.service';
import { Conversation } from '../../shared/entities/conversation.entity';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts';
import { RedisService } from '../redis/redis.service';
import { createHash } from 'crypto';

const SERIOUS_DISEASES = ['癌症', '心脏病', '脑梗', '糖尿病', '白血病'];
const DANGER_KEYWORDS = ['自杀', '自残', '轻生'];
const DISCLAIMER = '\n\n⚠️ 以上仅供参考，建议及时就医确诊。';

export interface ChatResult {
  answer: string;
  relatedEntities: { diseases: string[]; drugs: string[] };
  riskScore: number;
  aiModel: string;
  graphData: Record<string, unknown>;
}

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation)
    private convRepo: Repository<Conversation>,
    private aiClient: AIClientService,
    private ragService: RagService,
    private redis: RedisService,
  ) {}

  private checkDangerInput(question: string): string | null {
    if (DANGER_KEYWORDS.some((kw) => question.includes(kw))) {
      return '如果您或身边的人有极端想法，请拨打心理援助热线：400-161-9995。本平台仅提供医药知识参考。';
    }
    return null;
  }

  private assessRisk(question: string, answer: string, context: RAGContext): number {
    let score = 0;
    if (SERIOUS_DISEASES.some((d) => question.includes(d) || answer.includes(d))) score += 3;
    if (context.diseases.length + context.drugs.length < 2) score += 2;
    return score;
  }

  private ensureDisclaimer(answer: string): string {
    if (!answer.includes('仅供参考') && !answer.includes('就医')) {
      return answer + DISCLAIMER;
    }
    return answer;
  }

  private sanitizeAnswer(answer: string): string {
    return answer
      .replace(/您得了/g, '可能是')
      .replace(/确诊为/g, '可能是')
      .replace(/你得了/g, '可能是');
  }

  async chat(
    userId: string,
    question: string,
    sessionId?: string,
  ): Promise<ChatResult> {
    const danger = this.checkDangerInput(question);
    if (danger) {
      return {
        answer: danger,
        relatedEntities: { diseases: [], drugs: [] },
        riskScore: 5,
        aiModel: 'none',
        graphData: {},
      };
    }

    const context = await this.ragService.buildContext(question);
    const userPrompt = buildUserPrompt(context.graphText, question);
    const model = this.aiClient.selectModel(question, userPrompt.length) as AIModel;

    const graphVersion = this.redis.isEnabled() ? Number((await this.redis.getString('graph_cache_version')) ?? '1') || 1 : 1;
    const cacheKey = this.redis.isEnabled()
      ? `chat:answer:v${graphVersion}:${createHash('md5').update(question).digest('hex')}`
      : null;

    let answer: string;
    let riskScore: number;
    let aiModel: string;

    if (cacheKey) {
      const cached = await this.redis.getString(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { answer: string; riskScore: number; aiModel: string };
        answer = parsed.answer;
        riskScore = parsed.riskScore;
        aiModel = parsed.aiModel;
      } else {
        const answerRaw = await this.aiClient.generate(
          [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt }],
          { model },
        );
        answer = this.sanitizeAnswer(this.ensureDisclaimer(answerRaw));
        riskScore = this.assessRisk(question, answer, context);
        aiModel = model;
      }
    } else {
      const answerRaw = await this.aiClient.generate(
        [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: userPrompt }],
        { model },
      );
      answer = this.sanitizeAnswer(this.ensureDisclaimer(answerRaw));
      riskScore = this.assessRisk(question, answer, context);
      aiModel = model;
    }

    const relatedEntities = {
      diseases: context.diseases.map((d) => d.name),
      drugs: context.drugs.map((d) => d.name),
    };

    const conv = this.convRepo.create({
      userId,
      sessionId: sessionId ?? null,
      question,
      answer,
      graphData: { diseases: context.diseases, drugs: context.drugs },
      aiModel,
      riskScore,
      reviewStatus: riskScore >= 4 ? 'pending' : 'approved',
    });
    await this.convRepo.save(conv);

    if (cacheKey && riskScore < 4) {
      // 只缓存已通过场景，避免高风险内容的策略变化导致不一致
      await this.redis.setex(
        cacheKey,
        3600,
        JSON.stringify({
          answer,
          riskScore,
          aiModel,
        }),
      );
    }

    return {
      answer,
      relatedEntities,
      riskScore,
      aiModel,
      graphData: { diseases: context.diseases, drugs: context.drugs },
    };
  }

  async getHistory(userId: string, sessionId?: string, limit = 20) {
    const qb = this.convRepo
      .createQueryBuilder('c')
      .where('c.user_id = :userId', { userId })
      .orderBy('c.created_at', 'DESC')
      .take(limit);
    if (sessionId) qb.andWhere('c.session_id = :sessionId', { sessionId });
    return qb.getMany();
  }
}
