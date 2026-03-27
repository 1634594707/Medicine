import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../shared/entities/conversation.entity';
import { DoctorReview } from '../../shared/entities/doctor-review.entity';

export interface AuditQueueItem {
  id: string;
  question: string;
  answer: string;
  riskScore: number;
  aiModel: string | null;
  graphData: Record<string, unknown> | null;
  reviewStatus: string;
  createdAt: Date;
}

export interface AuditDetail extends AuditQueueItem {
  sessionId: string | null;
  reviews: { reviewResult: string; correctedAnswer?: string; doctorReply?: string; feedback?: string; reviewedAt: Date }[];
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(Conversation)
    private convRepo: Repository<Conversation>,
    @InjectRepository(DoctorReview)
    private reviewRepo: Repository<DoctorReview>,
  ) {}

  async getQueue(
    status?: string,
    limit = 50,
  ): Promise<AuditQueueItem[]> {
    const qb = this.convRepo
      .createQueryBuilder('c')
      .select(['c.id', 'c.question', 'c.answer', 'c.riskScore', 'c.aiModel', 'c.graphData', 'c.reviewStatus', 'c.createdAt'])
      .orderBy('c.created_at', 'DESC')
      .take(limit);
    if (status) {
      qb.where('c.review_status = :status', { status });
    } else {
      qb.where('(c.review_status = :pending OR c.risk_score >= 4)', { pending: 'pending' });
    }
    const list = await qb.getMany();
    return list.map((c) => ({
      id: c.id,
      question: c.question,
      answer: c.answer,
      riskScore: c.riskScore,
      aiModel: c.aiModel,
      graphData: c.graphData,
      reviewStatus: c.reviewStatus,
      createdAt: c.createdAt,
    }));
  }

  async getDetail(id: string): Promise<AuditDetail> {
    const conv = await this.convRepo.findOne({
      where: { id },
      relations: ['user'],
    });
    if (!conv) throw new NotFoundException('对话不存在');
    const reviews = await this.reviewRepo.find({
      where: { conversationId: id },
      order: { reviewedAt: 'DESC' },
    });
    return {
      id: conv.id,
      question: conv.question,
      answer: conv.answer,
      riskScore: conv.riskScore,
      aiModel: conv.aiModel,
      graphData: conv.graphData,
      reviewStatus: conv.reviewStatus,
      createdAt: conv.createdAt,
      sessionId: conv.sessionId,
      reviews: reviews.map((r) => ({
        reviewResult: r.reviewResult,
        correctedAnswer: r.correctedAnswer ?? undefined,
        doctorReply: r.doctorReply ?? undefined,
        feedback: r.feedback ?? undefined,
        reviewedAt: r.reviewedAt,
      })),
    };
  }

  async approve(conversationId: string, doctorId: string) {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('对话不存在');
    await this.convRepo.update(conversationId, { reviewStatus: 'approved' });
    await this.reviewRepo.save(
      this.reviewRepo.create({
        conversationId,
        doctorId,
        reviewResult: 'approved',
      }),
    );
    return { success: true };
  }

  async correct(conversationId: string, doctorId: string, correctedAnswer: string, feedback?: string) {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('对话不存在');
    await this.convRepo.update(conversationId, { answer: correctedAnswer, reviewStatus: 'corrected' });
    await this.reviewRepo.save(
      this.reviewRepo.create({
        conversationId,
        doctorId,
        reviewResult: 'corrected',
        correctedAnswer,
        feedback,
      }),
    );
    return { success: true };
  }

  async reply(conversationId: string, doctorId: string, doctorReply: string) {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('对话不存在');
    await this.convRepo.update(conversationId, { reviewStatus: 'replied' });
    await this.reviewRepo.save(
      this.reviewRepo.create({
        conversationId,
        doctorId,
        reviewResult: 'replied',
        doctorReply,
      }),
    );
    return { success: true };
  }

  async flag(conversationId: string, doctorId: string, feedback?: string) {
    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('对话不存在');
    await this.convRepo.update(conversationId, { reviewStatus: 'flagged' });
    await this.reviewRepo.save(
      this.reviewRepo.create({
        conversationId,
        doctorId,
        reviewResult: 'flagged',
        feedback,
      }),
    );
    return { success: true };
  }
}
