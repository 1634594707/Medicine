import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MinLength } from 'class-validator';

export class CorrectDto {
  @ApiProperty({ description: '修正后的答案' })
  @IsString()
  @MinLength(1)
  correctedAnswer: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  feedback?: string;
}

export class ReplyDto {
  @ApiProperty({ description: '医生直接回复' })
  @IsString()
  @MinLength(1)
  doctorReply: string;
}

export class FlagDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  feedback?: string;
}
