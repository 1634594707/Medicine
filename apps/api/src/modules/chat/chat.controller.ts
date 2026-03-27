import { Controller, Post, Get, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { ChatRequestDto } from './dto/chat-request.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../shared/entities/user.entity';

@ApiTags('AI 对话')
@ApiBearerAuth()
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @ApiOperation({ summary: '发送咨询消息' })
  async chat(
    @Body() dto: ChatRequestDto,
    @CurrentUser() user: User,
  ) {
    return this.chatService.chat(user.id, dto.message, dto.sessionId);
  }

  @Get('history')
  @ApiOperation({ summary: '获取对话历史' })
  async history(
    @CurrentUser() user: User,
    @Query('sessionId') sessionId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getHistory(user.id, sessionId, limit ? parseInt(limit, 10) : 20);
  }
}
