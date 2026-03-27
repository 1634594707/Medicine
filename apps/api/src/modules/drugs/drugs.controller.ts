import { Controller, Get, Post, Body, Query, UseGuards, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DrugsService } from './drugs.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../shared/entities/user.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SubmitDrugDto } from './dto/submit-drug.dto';
import { ApproveDrugDto } from './dto/approve-drug.dto';

@ApiTags('药品管理')
@ApiBearerAuth()
@Controller('drugs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'admin')
export class DrugsController {
  constructor(private readonly drugsService: DrugsService) {}

  @Post('submit')
  @ApiOperation({ summary: '提交药品（待审核）' })
  async submit(@Body() dto: SubmitDrugDto, @CurrentUser() user: User) {
    return this.drugsService.submit(
      user.id,
      dto.drugData,
      dto.type ?? 'create',
      dto.targetDrugId,
    );
  }

  @Get('submissions')
  @ApiOperation({ summary: '我的药品提交记录' })
  async mySubmissions(@CurrentUser() user: User, @Query('status') status?: string) {
    return this.drugsService.getMySubmissions(user.id, status);
  }

  @Get('list')
  @ApiOperation({ summary: '图谱中的药品列表（用于选择）' })
  async list(@Query('limit') limit?: string) {
    return this.drugsService.getDrugsFromGraph(limit ? parseInt(limit, 10) : 100);
  }

  @Post('submissions/:id/approve')
  @ApiOperation({ summary: '审批药品提交（写关系库 + 触发 Neo4j 同步）' })
  async approve(@Param('id') id: string, @Body() dto: ApproveDrugDto, @CurrentUser() user: User) {
    return this.drugsService.approveSubmission(id, user.id, dto.reviewComment);
  }
}
