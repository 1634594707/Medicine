import { ApiProperty } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString } from 'class-validator';

export class SubmitDrugDto {
  @ApiProperty({ description: '药品数据（名称、用法、适应症等）' })
  @IsObject()
  drugData: Record<string, unknown>;

  @ApiProperty({ enum: ['create', 'update', 'delete'], default: 'create' })
  @IsOptional()
  @IsString()
  type?: 'create' | 'update' | 'delete';

  @ApiProperty({ required: false, description: '更新/删除时的目标药品ID' })
  @IsOptional()
  @IsString()
  targetDrugId?: string;
}
