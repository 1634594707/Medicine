import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength, MinLength } from 'class-validator';

export class ChatRequestDto {
  @ApiProperty({ example: '我头痛发烧，能吃什么药？' })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  message: string;

  @ApiProperty({ required: false, description: '会话 ID，用于多轮对话' })
  @IsOptional()
  @IsString()
  sessionId?: string;
}
