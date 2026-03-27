import { Controller, Get } from '@nestjs/common';
import { Public } from './modules/auth/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get()
  root() {
    return {
      name: '医药知识图谱平台 API',
      version: '0.1',
      docs: '/api/docs',
      health: '/api/graph/health',
    };
  }
}
