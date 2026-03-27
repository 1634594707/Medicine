import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutboxEvent } from '../../shared/entities/outbox-event.entity';
import { OutboxProcessorService } from './outbox-processor.service';

@Module({
  imports: [TypeOrmModule.forFeature([OutboxEvent])],
  providers: [OutboxProcessorService],
})
export class OutboxModule {}

