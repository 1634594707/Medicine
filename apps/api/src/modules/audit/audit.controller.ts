import { Controller, Get, Post, Param, Query, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../../shared/entities/user.entity';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CorrectDto, ReplyDto, FlagDto } from './dto/audit-action.dto';

@ApiTags('审核')
@ApiBearerAuth()
@Controller('audit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('doctor', 'admin')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('queue')
  @ApiOperation({ summary: '待审核对话队列' })
  async queue(
    @Query('status') status?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.getQueue(status, limit ? parseInt(limit, 10) : 50);
  }

  @Get(':id')
  @ApiOperation({ summary: '审核详情' })
  async detail(@Param('id') id: string) {
    return this.auditService.getDetail(id);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: '通过' })
  async approve(@Param('id') id: string, @CurrentUser() user: User) {
    return this.auditService.approve(id, user.id);
  }

  @Post(':id/correct')
  @ApiOperation({ summary: '修正答案' })
  async correct(@Param('id') id: string, @Body() dto: CorrectDto, @CurrentUser() user: User) {
    return this.auditService.correct(id, user.id, dto.correctedAnswer, dto.feedback);
  }

  @Post(':id/reply')
  @ApiOperation({ summary: '直接回复' })
  async reply(@Param('id') id: string, @Body() dto: ReplyDto, @CurrentUser() user: User) {
    return this.auditService.reply(id, user.id, dto.doctorReply);
  }

  @Post(':id/flag')
  @ApiOperation({ summary: '标记预警' })
  async flag(@Param('id') id: string, @Body() dto: FlagDto, @CurrentUser() user: User) {
    return this.auditService.flag(id, user.id, dto.feedback);
  }
}
