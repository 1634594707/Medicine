import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Conversation } from '../../shared/entities/conversation.entity';
import { GraphModule } from '../graph/graph.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { RagService } from './rag.service';

@Module({
  imports: [TypeOrmModule.forFeature([Conversation]), GraphModule],
  controllers: [ChatController],
  providers: [ChatService, RagService],
  exports: [ChatService],
})
export class ChatModule {}
