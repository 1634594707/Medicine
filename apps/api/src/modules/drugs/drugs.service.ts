import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DrugSubmission } from '../../shared/entities/drug-submission.entity';
import { OutboxEvent } from '../../shared/entities/outbox-event.entity';
import { Neo4jService } from '../neo4j/neo4j.service';

@Injectable()
export class DrugsService {
  constructor(
    @InjectRepository(DrugSubmission)
    private submissionRepo: Repository<DrugSubmission>,
    @InjectRepository(OutboxEvent)
    private outboxRepo: Repository<OutboxEvent>,
    private dataSource: DataSource,
    private neo4j: Neo4jService,
  ) {}

  async submit(doctorId: string, drugData: Record<string, unknown>, type: 'create' | 'update' | 'delete' = 'create', targetDrugId?: string) {
    const sub = this.submissionRepo.create({
      doctorId,
      drugData,
      submissionType: type,
      targetDrugId: targetDrugId ?? null,
      status: 'pending',
    });
    return this.submissionRepo.save(sub);
  }

  /**
   * 医生审批药品提交：
   * 1) 本地事务更新关系库状态
   * 2) 写入 outbox 事件
   * 3) Neo4j 同步由 outbox 轮询服务消费，保证最终一致
   */
  async approveSubmission(submissionId: string, reviewerId: string, reviewComment?: string) {
    return this.dataSource.transaction(async (manager) => {
      const subRepo = manager.getRepository(DrugSubmission);
      const eventRepo = manager.getRepository(OutboxEvent);

      const sub = await subRepo.findOne({ where: { id: submissionId } });
      if (!sub) throw new NotFoundException('药品提交不存在');
      if (sub.status !== 'pending') {
        return { success: true, already: true };
      }

      sub.status = 'approved';
      sub.reviewerId = reviewerId;
      sub.reviewComment = reviewComment ?? null;
      sub.reviewedAt = new Date();
      await subRepo.save(sub);

      const eventId = `drug-sync:${sub.id}`; // 审批幂等：已处理不再写新事件
      const exists = await eventRepo.findOne({ where: { eventId } });
      if (!exists) {
        const payload = {
          submissionType: sub.submissionType as 'create' | 'update' | 'delete',
          targetDrugId: sub.targetDrugId ?? undefined,
          drugData: sub.drugData ?? undefined,
        };
        await eventRepo.insert({
          eventId,
          eventType: 'DRUG_SUBMISSION_SYNC',
          payload,
          status: 'pending',
          attempts: 0,
          nextAttemptAt: null,
          createdAt: new Date(),
          processedAt: null,
        });
      }

      return { success: true };
    });
  }

  async getMySubmissions(doctorId: string, status?: string) {
    const qb = this.submissionRepo
      .createQueryBuilder('s')
      .where('s.doctor_id = :doctorId', { doctorId })
      .orderBy('s.submitted_at', 'DESC')
      .take(50);
    if (status) qb.andWhere('s.status = :status', { status });
    return qb.getMany();
  }

  async getDrugsFromGraph(limit = 100) {
    const records = await this.neo4j.run<{ name: string }>(
      'MATCH (d:Drug) RETURN d.name as name LIMIT $limit',
      { limit },
    );
    return records.map((r) => r.name);
  }
}
