# 医药智能知识图谱平台（Medical KG Platform）

面向患者与医生的医药知识图谱 + AI 对话平台：患者端 AI 咨询、图谱可视化与搜索；医生端药品/疾病管理、AI 回答审核与图谱维护。详见 [design.md](./design.md)。

**技术栈：** NestJS (API) + Next.js 14 (Web / 医生后台) + Neo4j + PostgreSQL + Redis + DeepSeek/Kimi API。Monorepo（Turborepo），适配 Cursor / Windsurf 等 AI 编程工具。

---

## 一、项目结构

```
medical-kg-platform/
├── 📁 .cursor/                    # Cursor IDE 配置
│   ├── rules/
│   │   ├── backend-rules.mdc      # 后端代码规范
│   │   ├── frontend-rules.mdc     # 前端代码规范
│   │   ├── database-rules.mdc     # 数据库规范
│   │   └── ai-service-rules.mdc   # AI服务规范
│   └── templates/
│       ├── api-endpoint.template  # API模板
│       └── vue-component.template # Vue组件模板
│
├── 📁 .windsurf/                  # Windsurf 配置
│   ├── instructions.md            # 全局指令
│   └── context/                   # 上下文文件
│       ├── architecture.md
│       └── tech-spec.md
│
├── 📁 apps/                       # 单体应用（Monorepo）
│   ├── 📁 web/                    # 患者端 Web（Next.js 14）
│   │   ├── app/                   # App Router
│   │   ├── components/
│   │   ├── lib/
│   │   └── package.json
│   │
│   ├── 📁 doctor-portal/          # 医生后台（Next.js 14）
│   │   ├── app/
│   │   ├── components/
│   │   └── package.json
│   │
│   └── 📁 api/                    # 后端 API（NestJS）
│       ├── src/
│       │   ├── modules/
│       │   │   ├── auth/          # 认证模块
│       │   │   ├── chat/          # AI对话模块
│       │   │   ├── graph/         # 知识图谱模块
│       │   │   ├── drugs/         # 药品管理模块
│       │   │   └── audit/         # 审核模块
│       │   ├── shared/            # 共享代码
│       │   └── main.ts
│       └── package.json
│
├── 📁 packages/                   # 共享包
│   ├── 📁 shared-types/           # TypeScript 类型定义
│   ├── 📁 ui-components/          # 共享 UI 组件（shadcn/ui）
│   ├── 📁 neo4j-schema/           # Neo4j 图模型定义
│   └── 📁 prompts/                # AI Prompt 模板
│
├── 📁 infrastructure/             # 基础设施即代码
│   ├── docker/
│   ├── k8s/
│   └── terraform/
│
├── 📁 ai-context/                 # AI 工具专用上下文
│   ├── prd.md                     # 产品需求文档
│   ├── tech-spec.md               # 技术规格
│   ├── api-spec.yaml              # OpenAPI 规范
│   ├── database-schema.sql        # 数据库Schema
│   ├── neo4j-cypher.md            # Cypher查询参考
│   └── implementation-plans/      # 分阶段实现计划
│       ├── phase-1-auth.md
│       ├── phase-2-graph.md
│       ├── phase-3-ai-chat.md
│       └── phase-4-doctor-portal.md
│
├── 📁 scripts/                    # 自动化脚本
│   ├── setup.sh                   # 一键初始化
│   ├── dev-start.sh               # 开发环境启动
│   └── ai-generate.sh             # AI代码生成辅助
│
├── docker-compose.yml
├── turbo.json                     # Turborepo 配置
└── README.md
```

### 快速开始

```bash
# 安装依赖（需 Node.js 18+；推荐 pnpm，也可在根目录与各 app 下分别 npm install）
pnpm install

# 启动基础设施（PostgreSQL、Neo4j、Redis）
docker-compose -f docker-compose.dev.yml up -d postgres neo4j redis

# 配置环境变量：将 apps/api/.env.example 复制为 apps/api/.env.local 并按需修改

# 仅启动 API（开发时数据库 synchronize: true 会自动建表）
pnpm --filter @medical-kg/api dev
# 或全量开发：pnpm turbo run dev
```

- 患者端: http://localhost:3000  
- 医生端: http://localhost:3002  
- API 文档: http://localhost:3001/api/docs  
- Neo4j Browser: http://localhost:7474  

**默认账号（需先执行种子脚本）**  
在项目根目录执行 `pnpm --filter @medical-kg/api seed:users` 后可用：

| 端       | 用户名    | 密码        |
|----------|-----------|-------------|
| 医生后台 | `doctor01` | `Doctor123!` |
| 患者端   | `patient01` | `Patient123!` |

---

## 二、技术栈（AI 工具友好型）

### 后端：NestJS + TypeScript（替代 Python FastAPI）

**为什么选择 NestJS：**
- **TypeScript 原生支持**：类型安全，AI 工具生成代码更准确
- **模块化架构**：清晰的模块结构，便于 AI 理解项目边界
- **装饰器语法**：声明式编程，AI 容易学习和生成
- **生态完善**：内置支持 GraphQL、WebSocket、Swagger
- **Cursor/Windsurf 支持好**：TypeScript 是这些工具最擅长的语言

```typescript
// AI 容易理解和生成的 NestJS 代码示例
@Controller('chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly graphService: GraphService,
    private readonly aiClient: AIClient,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async chat(@Body() dto: ChatRequestDto, @CurrentUser() user: User) {
    // 1. 提取实体
    const entities = await this.chatService.extractEntities(dto.message);
    
    // 2. 查询知识图谱
    const graphData = await this.graphService.queryByEntities(entities);
    
    // 3. AI 生成回答
    const response = await this.aiClient.generateResponse(dto.message, graphData);
    
    // 4. 保存记录
    await this.chatService.saveConversation(user.id, dto, response);
    
    return response;
  }
}
```

### 前端：Next.js 14 + shadcn/ui（替代 Vue 3）

**为什么选择 Next.js 14：**
- **React Server Components**：减少客户端代码，AI 生成更高效
- **App Router**：文件系统路由，结构清晰
- **shadcn/ui**：Tailwind CSS + Radix UI，AI 容易生成一致的设计
- **TypeScript 全栈**：前后端类型共享
- **Vercel AI SDK**：内置流式响应支持，AI 对话体验好

```typescript
// Server Component - AI 容易生成
// app/chat/page.tsx
import { ChatInterface } from '@/components/chat/chat-interface';
import { getServerSession } from 'next-auth';

export default async function ChatPage() {
  const session = await getServerSession();
  
  return (
    <div className="container mx-auto max-w-4xl py-8">
      <h1 className="text-2xl font-bold mb-6">AI 医药助手</h1>
      <ChatInterface userId={session.user.id} />
    </div>
  );
}
```

### 数据库：保持 Neo4j + PostgreSQL + Redis

但使用 **Prisma** 作为 ORM（PostgreSQL），**@neo4j/graphql** 或原生驱动。

### AI 服务：Vercel AI SDK + 多模型支持

```typescript
// packages/ai-sdk/index.ts
import { createOpenAI } from '@ai-sdk/openai';
import { createDeepSeek } from './providers/deepseek';
import { createKimi } from './providers/kimi';
import { streamText, generateText } from 'ai';

// 统一接口，便于 AI 工具生成代码
export class MedicalAIClient {
  async generateResponse(
    message: string, 
    graphData: GraphData,
    options?: { model?: 'deepseek' | 'kimi'; stream?: boolean }
  ) {
    const model = this.selectModel(options?.model, message);
    const prompt = this.buildMedicalPrompt(message, graphData);
    
    if (options?.stream) {
      return streamText({ model, prompt });
    }
    
    return generateText({ model, prompt });
  }
}
```

---

## 三、AI 工具配置文件

### 3.1 Cursor Rules（`.cursor/rules/backend-rules.mdc`）

```markdown
---
description: Backend NestJS Development Rules
globs: ["apps/api/**/*.ts"]
alwaysApply: true
---

# Backend Development Rules

## Architecture
- Use NestJS modular architecture
- Each module: Controller → Service → Repository pattern
- DTOs in `dto/` folder with class-validator decorators
- Entities in `entities/` folder with TypeORM decorators

## Code Style
- Use TypeScript strict mode
- Prefer dependency injection over manual instantiation
- Use async/await, avoid callbacks
- Repository pattern for database access
- Service layer contains business logic

## Naming Conventions
- Controllers: `*.controller.ts`
- Services: `*.service.ts`  
- DTOs: `*.dto.ts` (suffix: RequestDto, ResponseDto)
- Entities: `*.entity.ts`
- Interfaces: `I*` prefix or `*.interface.ts`

## Error Handling
- Use NestJS HttpException or custom exceptions
- Global exception filter for consistent error format
- Always log errors with context

## Example Pattern
```typescript
// drug.service.ts
@Injectable()
export class DrugService {
  constructor(
    @InjectRepository(Drug)
    private drugRepo: Repository<Drug>,
    private neo4jService: Neo4jService,
    private cacheService: CacheService,
  ) {}

  async findBySymptoms(symptoms: string[]): Promise<DrugRecommendation[]> {
    // Implementation
  }
}
```

## Security
- All endpoints must have @UseGuards() except public ones
- Validate all inputs with class-validator
- Sanitize Neo4j queries to prevent injection
- Never expose sensitive data in logs
```

### 3.2 Windsurf 全局指令（`.windsurf/instructions.md`）

```markdown
# Medical KG Platform - AI Coding Instructions

## Project Context
这是一个医药智能知识图谱平台，包含：
- 患者端：AI 对话咨询、知识图谱可视化、搜索
- 医生端：药品/疾病管理、AI回答审核、知识图谱维护
- 后端：NestJS API、Neo4j 知识图谱、多模型 AI 集成

## Tech Stack
- Backend: NestJS + TypeScript + TypeORM + Neo4j
- Frontend: Next.js 14 + React Server Components + shadcn/ui
- Database: PostgreSQL (业务) + Neo4j (图谱) + Redis (缓存)
- AI: DeepSeek API + Kimi API + Vercel AI SDK
- Deployment: Docker + Kubernetes

## Coding Principles
1. **Type Safety**: 所有代码必须 TypeScript 严格模式，any 类型需要注释说明
2. **Modularity**: 功能模块化，单一职责，便于测试
3. **Documentation**: 复杂逻辑必须添加 JSDoc 注释
4. **Error Handling**: 所有异步操作必须有 try-catch，错误要有上下文
5. **Performance**: 数据库查询考虑 N+1 问题，使用 DataLoader 或 JOIN

## When Generating Code
1. 首先检查 `ai-context/` 目录下的相关规格文档
2. 遵循 `.cursor/rules/` 中的代码规范
3. 生成代码后，提供简要的实现说明
4. 如果涉及数据库变更，同时生成 migration 文件

## File Organization
- 新功能放在对应的 module 目录下
- 共享代码放在 `packages/` 或 `apps/api/src/shared/`
- 测试文件与源文件同级，命名 `*.spec.ts` 或 `*.e2e-spec.ts`

## API Design
- RESTful API，使用资源命名（/drugs, /diseases）
- 响应格式统一：`{ success: boolean, data: T, message?: string }`
- 分页使用 cursor-based，避免 offset
- 认证使用 JWT，存储在 HttpOnly cookie
```

---

## 四、分阶段实现计划（AI 工具优化版）

每个阶段都包含：**提示词模板**、**文件清单**、**验收标准**，便于你直接复制到 AI 工具中执行。

### Phase 1: 基础架构与认证（Week 1-2）

**提示词模板（复制到 Cursor/Windsurf）：**

```
基于 ai-context/tech-spec.md 和 phase-1-auth.md，实现医药知识图谱平台的基础架构：

1. 初始化 NestJS 项目（apps/api/）：
   - 配置 TypeScript 严格模式
   - 设置 ESLint + Prettier
   - 配置环境变量管理（@nestjs/config）
   - 设置 Swagger 文档

2. 数据库连接：
   - PostgreSQL: TypeORM 配置，自动同步关闭，使用 migrations
   - Neo4j: 配置连接池，健康检查端点
   - Redis: ioredis 配置，缓存服务封装

3. 认证模块（apps/api/src/modules/auth/）：
   - 用户实体（User）: id, username, email, passwordHash, role, status
   - 医生档案实体（DoctorProfile）: 关联 User，包含资质信息
   - JWT 策略: accessToken (15min) + refreshToken (7d)
   - 注册/登录/刷新接口
   - 角色守卫（RolesGuard）: @Roles('patient', 'doctor', 'admin')

4. 全局异常处理和日志：
   - 统一响应格式
   - Winston 日志，区分环境

要求：
- 所有代码 TypeScript 严格类型
- 生成对应的 migration 文件
- 提供 docker-compose.yml 用于本地开发
- 编写基础 E2E 测试

参考文件：
- ai-context/database-schema.sql
- .cursor/rules/backend-rules.mdc
```

**交付物清单：**
```
apps/api/
├── src/
│   ├── modules/
│   │   └── auth/
│   │       ├── auth.controller.ts
│   │       ├── auth.service.ts
│   │       ├── auth.module.ts
│   │       ├── strategies/
│   │       │   ├── jwt.strategy.ts
│   │       │   └── refresh.strategy.ts
│   │       ├── guards/
│   │       │   ├── jwt-auth.guard.ts
│   │       │   └── roles.guard.ts
│   │       ├── decorators/
│   │       │   ├── current-user.decorator.ts
│   │       │   └── roles.decorator.ts
│   │       └── dto/
│   │           ├── login.dto.ts
│   │           ├── register.dto.ts
│   │           └── refresh-token.dto.ts
│   ├── shared/
│   │   ├── entities/
│   │   │   ├── user.entity.ts
│   │   │   └── doctor-profile.entity.ts
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   └── logger/
│   │       └── winston.config.ts
│   ├── config/
│   │   └── database.config.ts
│   └── main.ts
├── test/
│   └── auth.e2e-spec.ts
├── migrations/
│   └── 001-initial-schema.ts
└── docker-compose.dev.yml
```

---

### Phase 2: 知识图谱核心（Week 3-4）

**提示词模板：**

```
基于设计文档实现知识图谱核心模块（apps/api/src/modules/graph/）：

1. Neo4j 图模型定义（packages/neo4j-schema/）：
   - 节点：Disease, Drug, Symptom, Ingredient, Department
   - 关系：HAS_SYMPTOM, TREATS, CONTRAINDICATION, CONTAINS, INTERACTION
   - 属性定义参考 ai-context/neo4j-cypher.md

2. 图谱服务（graph.service.ts）：
   - queryBySymptoms(symptoms: string[]): 根据症状查询疾病和药品
   - queryDrugDetails(drugName: string): 查询药品完整信息
   - queryDiseaseNetwork(diseaseName: string): 查询疾病知识网络
   - 实现缓存层（Redis），TTL 1小时

3. 数据导入脚本：
   - 从 CSV/JSON 导入基础医药数据
   - 使用 Neo4j Bulk Import 或 UNWIND 批量插入
   - 数据清洗和验证

4. 图谱查询 API：
   - GET /graph/search?symptoms=头痛,发烧
   - GET /graph/drugs/:name
   - GET /graph/diseases/:name/network

要求：
- Cypher 查询参数化，防止注入
- 复杂查询使用 EXPLAIN 分析性能
- 提供查询性能优化建议
- 生成测试数据（mock-data/）
```

---

### Phase 3: AI 对话服务（Week 5-6）

**提示词模板：**

```
实现 AI 对话模块（apps/api/src/modules/chat/），这是系统核心：

1. AI 客户端封装（packages/ai-sdk/）：
   - 统一接口支持 DeepSeek 和 Kimi
   - 智能路由：简单问题用 DeepSeek，复杂问题用 Kimi
   - 流式响应支持（SSE）
   - 重试机制和熔断器

2. RAG 服务（rag.service.ts）：
   - 实体提取：基于规则 + 词典匹配（症状、药品、疾病）
   - 上下文构建：组装系统 Prompt + 图谱数据 + 用户问题
   - Prompt 模板管理（packages/prompts/medical-prompts.ts）

3. 对话服务（chat.service.ts）：
   - 多轮对话管理（session-based）
   - 风险评估：严重疾病检测、置信度评分
   - 后处理：添加免责声明、敏感词过滤

4. WebSocket 实时通信：
   - 流式推送 AI 回答
   - 打字机效果支持

5. API 端点：
   - POST /chat (HTTP SSE)
   - WebSocket /chat/stream
   - GET /chat/history

关键约束：
- 必须基于图谱数据回答，禁止 AI  hallucination
- 所有回答必须包含免责声明
- 高风险内容（risk_score >= 4）标记待审核
- 保存完整对话记录（包括使用的图谱数据）

参考：
- ai-context/prompts/system-prompt.md
- ai-context/prompts/user-prompt-template.md
```

---

### Phase 4: 医生后台（Week 7-8）

**提示词模板：**

```
实现医生后台模块（apps/doctor-portal/ 和 apps/api/src/modules/drugs/, audit/）：

1. 医生端前端（Next.js 14）：
   - 使用 shadcn/ui 组件库
   - 布局：侧边栏导航 + 主内容区
   - 主题：专业医疗风格（蓝白配色）

2. 药品管理页面：
   - 药品列表：表格展示，支持筛选、排序
   - 添加药品：分步表单（基本信息→成分→临床信息→关系）
   - 药品详情：标签页展示完整信息
   - 提交审核工作流

3. 审核队列页面：
   - 待审核对话列表：卡片式展示
   - 审核详情：对话历史 + 图谱数据 + AI置信度
   - 操作：通过/修正/回复/标记
   - 批量操作支持

4. 图谱可视化编辑：
   - 使用 ReactFlow 或 Cytoscape.js
   - 节点拖拽编辑
   - 关系连线操作
   - 实时保存

5. 统计仪表盘：
   - 个人贡献统计（ECharts）
   - 审核工作量统计
   - 数据质量评分

要求：
- 响应式设计，支持平板
- 表单验证使用 react-hook-form + zod
- 乐观更新提升用户体验
- 权限控制：不同角色看到不同菜单
```

---

### Phase 5: 患者端与部署（Week 9-10）

**提示词模板：**

```
实现患者端（apps/web/）和部署配置：

1. 患者端前端（Next.js 14）：
   - 首页：功能介绍 + 快速开始
   - AI 对话页：ChatGPT 风格界面，支持 Markdown
   - 图谱可视化：ECharts Graph，交互式探索
   - 搜索页：综合搜索 + 自动补全
   - 个人中心：历史记录、收藏夹

2. 对话界面细节：
   - 消息气泡区分用户/AI
   - 推荐卡片展示（相关疾病/药品）
   - 语音输入支持（Web Speech API）
   - 分享功能

3. 性能优化：
   - 图片懒加载
   - 组件代码分割
   - React Query 数据缓存

4. 部署配置：
   - Dockerfile 多阶段构建
   - docker-compose.prod.yml
   - Kubernetes manifests
   - GitHub Actions CI/CD
   - 环境变量配置文档

5. 监控与日志：
   - Sentry 错误监控
   - 健康检查端点
   - 日志聚合配置

验收标准：
- Lighthouse 评分 > 90
- 首屏加载 < 2s
- 支持 PWA
- 移动端适配良好
```

---

## 五、AI 工具使用技巧

### 5.1 Cursor 最佳实践

1. **使用 Composer 模式**：处理多文件重构时，使用 Ctrl+I 打开 Composer，描述需求让它自动修改多个文件

2. **@ 符号引用**：
   - `@file` - 引用特定文件作为上下文
   - `@folder` - 引用整个文件夹
   - `@code` - 引用代码片段
   - `@docs` - 引用外部文档

3. **代码生成提示词模板**：
   ```
   基于 @file:apps/api/src/modules/graph/graph.service.ts，
   实现 queryBySymptoms 方法：
   
   功能：根据症状列表查询相关疾病和药品
   输入：symptoms: string[]（如 ['头痛', '发烧']）
   输出：{ diseases: Disease[], drugs: Drug[] }
   
   要求：
   1. 使用 Neo4j 参数化查询
   2. 结果按匹配度排序
   3. 缓存到 Redis（TTL 1小时）
   4. 添加详细 JSDoc 注释
   ```

### 5.2 Windsurf 最佳实践

1. **Cascade 模式**：使用 Cascade 进行复杂任务分解，它会自动创建任务列表并执行

2. **上下文管理**：
   - 在 `.windsurf/context/` 放置架构文档
   - 使用 `@` 快速引用上下文文件
   - 定期使用 `/compact` 压缩对话历史

3. **代码审查**：
   ```
   /review 审查这段代码的安全性和性能：
   [粘贴代码]
   
   重点关注：
   1. SQL/Neo4j 注入风险
   2. N+1 查询问题
   3. 错误处理完整性
   ```

### 5.3 Kiro 最佳实践

1. **结构化提示**：Kiro 对结构化提示响应更好，使用 YAML/JSON 格式描述需求

2. **知识库集成**：将 `ai-context/` 目录作为知识库导入 Kiro

### 5.4 Trae 最佳实践

1. **Builder 模式**：使用 Builder 进行从零开始的项目搭建

2. **多轮对话**：Trae 擅长多轮对话，可以逐步细化需求

---

## 六、关键配置文件示例

### 6.1 `turbo.json`（Monorepo 配置）

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {},
    "test": {
      "dependsOn": ["build"]
    },
    "db:migrate": {
      "cache": false
    },
    "db:seed": {
      "cache": false
    }
  }
}
```

### 6.2 `docker-compose.dev.yml`

```yaml
version: '3.8'

services:
  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile.dev
    ports:
      - "3001:3001"
    volumes:
      - ./apps/api:/app
      - /app/node_modules
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://postgres:postgres@postgres:5432/medical_kg
      - NEO4J_URI=bolt://neo4j:7687
      - REDIS_URL=redis://redis:6379
    depends_on:
      - postgres
      - neo4j
      - redis

  web:
    build:
      context: .
      dockerfile: apps/web/Dockerfile.dev
    ports:
      - "3000:3000"
    volumes:
      - ./apps/web:/app
      - /app/node_modules
      - /app/.next
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:3001

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: medical_kg
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  neo4j:
    image: neo4j:5.15-community
    ports:
      - "7474:7474"
      - "7687:7687"
    environment:
      - NEO4J_AUTH=neo4j/password
      - NEO4J_PLUGINS=["apoc"]
    volumes:
      - neo4j_data:/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
  neo4j_data:
```

---

## 七、快速开始指南

### 一键初始化脚本（`scripts/setup.sh`）

```bash
#!/bin/bash
set -e

echo "🏥 医药知识图谱平台 - 开发环境初始化"

# 1. 检查依赖
command -v node >/dev/null 2>&1 || { echo "需要 Node.js 18+"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "需要 Docker"; exit 1; }

# 2. 安装依赖
echo "📦 安装依赖..."
npm install -g pnpm turbo
pnpm install

# 3. 配置环境变量
echo "⚙️ 配置环境变量..."
cp apps/api/.env.example apps/api/.env.local
cp apps/web/.env.example apps/web/.env.local

# 4. 启动基础设施
echo "🐳 启动数据库..."
docker-compose -f docker-compose.dev.yml up -d postgres neo4j redis

# 5. 等待服务就绪
echo "⏳ 等待数据库就绪..."
sleep 10

# 6. 运行迁移
echo "🔄 运行数据库迁移..."
cd apps/api && pnpm db:migrate && cd ../..

# 7. 生成测试数据
echo "🌱 生成测试数据..."
cd apps/api && pnpm db:seed && cd ../..

echo "✅ 初始化完成！"
echo ""
echo "启动开发服务器："
echo "  turbo run dev"
echo ""
echo "访问："
echo "  患者端: http://localhost:3000"
echo "  医生端: http://localhost:3002"
echo "  API文档: http://localhost:3001/api/docs"
echo "  Neo4j Browser: http://localhost:7474"
```

---

## 八、总结与建议

### 优化要点总结：

| 方面 | 原方案 | 优化后方案 | 优势 |
|------|--------|------------|------|
| **后端框架** | Python FastAPI | NestJS + TypeScript | AI工具支持更好，类型安全 |
| **前端框架** | Vue 3 | Next.js 14 + RSC | React生态，AI生成更准确 |
| **UI组件** | Element Plus | shadcn/ui | Tailwind CSS，易于AI生成 |
| **项目结构** | 传统分层 | Monorepo + Turborepo | 代码共享，构建优化 |
| **AI SDK** | 自建封装 | Vercel AI SDK | 标准化，流式响应支持 |
| **开发工具** | 无特定配置 | Cursor/Windsurf规则 | 上下文管理，代码规范 |

### 使用建议：

1. **分阶段开发**：严格按照 Phase 1-5 执行，每个阶段完成后进行代码审查
2. **频繁保存上下文**：使用 AI 工具时，定期保存对话上下文到 `ai-context/`
3. **代码审查**：AI 生成代码后，使用 `/review` 或人工检查安全性
4. **测试驱动**：每个模块要求 AI 同时生成单元测试
5. **文档同步**：代码变更后，使用 AI 更新相关文档

这套优化方案充分利用了现代 AI 编程工具的优势，可以大幅提升开发效率，同时保持代码质量和可维护性。需要我详细展开任何部分吗？