import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './modules/auth/auth.module';
import { AIModule } from './modules/ai/ai.module';
import { AuditModule } from './modules/audit/audit.module';
import { ChatModule } from './modules/chat/chat.module';
import { DrugsModule } from './modules/drugs/drugs.module';
import { GraphModule } from './modules/graph/graph.module';
import { LoggingModule } from './modules/logging/logging.module';
import { OutboxModule } from './modules/outbox/outbox.module';
import { RedisModule } from './modules/redis/redis.module';
import { Neo4jModule } from './modules/neo4j/neo4j.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { User } from './shared/entities/user.entity';
import { DoctorProfile } from './shared/entities/doctor-profile.entity';
import { Conversation } from './shared/entities/conversation.entity';
import { DoctorReview } from './shared/entities/doctor-review.entity';
import { DrugSubmission } from './shared/entities/drug-submission.entity';
import { OutboxEvent } from './shared/entities/outbox-event.entity';
import { AuditLog } from './shared/entities/audit-log.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env.local', '.env'] }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DB_HOST ?? 'localhost',
        port: parseInt(process.env.DB_PORT ?? '5432', 10),
        username: process.env.DB_USER ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        database: process.env.DB_NAME ?? 'medical_kg',
        entities: [User, DoctorProfile, Conversation, DoctorReview, DrugSubmission, OutboxEvent, AuditLog],
        synchronize: process.env.NODE_ENV === 'development',
        logging: process.env.NODE_ENV === 'development',
      }),
    }),
    AuthModule,
    AIModule,
    Neo4jModule,
    GraphModule,
    ChatModule,
    AuditModule,
    DrugsModule,
    LoggingModule,
    OutboxModule,
    RedisModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
