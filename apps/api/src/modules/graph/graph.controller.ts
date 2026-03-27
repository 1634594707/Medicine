import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GraphService } from './graph.service';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('知识图谱')
@Controller('graph')
export class GraphController {
  constructor(private readonly graphService: GraphService) {}

  @Public()
  @Get('search')
  @ApiOperation({ summary: '按症状搜索疾病与药品' })
  @ApiQuery({ name: 'symptoms', description: '症状列表，逗号分隔', example: '头痛,发烧' })
  async search(@Query('symptoms') symptomsStr?: string) {
    const symptoms = symptomsStr
      ? symptomsStr.split(',').map((s) => s.trim()).filter(Boolean)
      : [];
    return this.graphService.queryBySymptoms(symptoms);
  }

  @Public()
  @Get('drugs/:name')
  @ApiOperation({ summary: '药品详情' })
  async drugDetails(@Param('name') name: string) {
    const result = await this.graphService.queryDrugDetails(decodeURIComponent(name));
    if (!result) return { success: false, message: '未找到该药品' };
    return result;
  }

  @Public()
  @Get('diseases/:name/network')
  @ApiOperation({ summary: '疾病知识网络' })
  async diseaseNetwork(@Param('name') name: string) {
    return this.graphService.queryDiseaseNetwork(decodeURIComponent(name));
  }

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Neo4j 健康检查' })
  async health() {
    const ok = await this.graphService.healthCheck();
    return { neo4j: ok ? 'connected' : 'disconnected' };
  }
}
