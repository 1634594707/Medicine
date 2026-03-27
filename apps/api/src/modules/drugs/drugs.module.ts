import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DrugSubmission } from '../../shared/entities/drug-submission.entity';
import { OutboxEvent } from '../../shared/entities/outbox-event.entity';
import { DrugsController } from './drugs.controller';
import { DrugsService } from './drugs.service';

@Module({
  imports: [TypeOrmModule.forFeature([DrugSubmission, OutboxEvent])],
  controllers: [DrugsController],
  providers: [DrugsService],
  exports: [DrugsService],
})
export class DrugsModule {}
