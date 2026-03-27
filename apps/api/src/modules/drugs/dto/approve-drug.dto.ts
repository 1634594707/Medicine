import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ApproveDrugDto {
  @ApiPropertyOptional({ description: '审核备注（不用于展示的内部说明）' })
  @IsOptional()
  @IsString()
  reviewComment?: string;
}

