import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OutboxEvent } from '../../shared/entities/outbox-event.entity';
import { Neo4jService } from '../neo4j/neo4j.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class OutboxProcessorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxProcessorService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  // 生产可用队列；这里先用轮询实现“事件最终一致”的最小闭环
  private readonly intervalMs = 3000;
  private readonly batchSize = 10;
  private readonly maxAttempts = 8;

  constructor(
    @InjectRepository(OutboxEvent) private readonly outboxRepo: Repository<OutboxEvent>,
    private readonly neo4j: Neo4jService,
    private readonly redis: RedisService,
  ) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.tick(), this.intervalMs);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const now = new Date();
      const events = await this.outboxRepo
        .createQueryBuilder('e')
        .where('e.status = :status', { status: 'pending' })
        .andWhere('(e.nextAttemptAt IS NULL OR e.nextAttemptAt <= :now)', { now })
        .orderBy('e.createdAt', 'ASC')
        .limit(this.batchSize)
        .getMany();

      for (const event of events) {
        await this.handleEvent(event);
      }
    } catch (e) {
      this.logger.warn(`outbox tick failed: ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }

  private async handleEvent(event: OutboxEvent): Promise<void> {
    // 简单“领取”事件；允许重复消费但依赖 Neo4j MERGE 幂等
    await this.outboxRepo.update({ id: event.id }, { status: 'processing' });
    try {
      if (event.eventType === 'DRUG_SUBMISSION_SYNC') {
        const payload = event.payload as {
          submissionType: 'create' | 'update' | 'delete';
          targetDrugId?: string | null;
          drugData?: Record<string, unknown> | null;
        };
        await this.neo4j.applyDrugSubmissionToGraph({
          eventId: event.eventId,
          submissionType: payload.submissionType,
          targetDrugId: payload.targetDrugId ?? null,
          drugData: payload.drugData ?? null,
        });

        // 图谱变更后：提升缓存版本号，让缓存整体失效收敛到新数据
        if (this.redis.isEnabled()) {
          await this.redis.incr('graph_cache_version');
        }
      }

      await this.outboxRepo.update(
        { id: event.id },
        { status: 'success', processedAt: new Date(), attempts: Math.max(event.attempts, 0) },
      );
    } catch (e) {
      const attempts = event.attempts + 1;
      const backoffMs = Math.min(10 * 60 * 1000, 2000 * Math.pow(2, attempts));
      const nextAttemptAt = attempts >= this.maxAttempts ? null : new Date(Date.now() + backoffMs);

      await this.outboxRepo.update(
        { id: event.id },
        {
          status: attempts >= this.maxAttempts ? 'dead' : 'pending',
          attempts,
          nextAttemptAt,
        },
      );

      this.logger.warn(
        `outbox event failed: id=${event.id} eventType=${event.eventType} attempts=${attempts} err=${String(
          (e as Error)?.message ?? e,
        )}`,
      );
    }
  }
}

