/**
 * 简化版 ETL：从多源药品数据构建知识图谱基础实体与关系
 *
 * 运行：
 *   pnpm --filter @medical-kg/api ts-node src/scripts/etl-drugs.ts
 *
 * 说明：这里用本地 sample-data 演示“清洗/标准化 + 去重 + 入图谱”的流程，
 * 生产你可以把 sample-data 换成实际 CSV/JSON 多源文件。
 */
import neo4j from 'neo4j-driver';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { Neo4jService } from '../modules/neo4j/neo4j.service';
import { randomUUID } from 'crypto';

// 读取 .env（不依赖 dotenv）
const dir = resolve(__dirname, '../..');
for (const f of ['.env.local', '.env']) {
  const p = resolve(dir, f);
  if (existsSync(p)) {
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^([^#=]+)=(.*)$/);
      if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, '');
    }
    break;
  }
}

type DrugSource = { source: string; drugData: Record<string, unknown> };

function loadSampleSources(): DrugSource[] {
  const p = resolve(__dirname, 'sample-data/drug_sources.json');
  const raw = readFileSync(p, 'utf8');
  return JSON.parse(raw) as DrugSource[];
}

function cleanString(v: unknown): string | undefined {
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  return s ? s : undefined;
}

// 简化清洗：把字段名标准化到图谱写入期望的 key（如 generic_name / side_effects）
function normalizeDrugData(input: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...input };
  out.name = cleanString(input.name ?? input.drug_name) ?? out.name;
  out.generic_name = cleanString(input.generic_name ?? input.genericName) ?? out.generic_name;
  out.side_effects = cleanString(input.side_effects ?? input.sideEffects) ?? out.side_effects;
  out.precautions = cleanString(input.precautions) ?? out.precautions;
  out.usage = cleanString(input.usage) ?? out.usage;
  out.description = cleanString(input.description) ?? out.description;
  return out;
}

async function main() {
  const uri = process.env.NEO4J_URI ?? 'bolt://localhost:7687';
  const user = process.env.NEO4J_USER ?? 'neo4j';
  const password = process.env.NEO4J_PASSWORD ?? 'password';

  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();
  const eventId = `etl-${randomUUID()}`;

  try {
    // 清理（开发演示用）
    await session.run('MATCH (n) DETACH DELETE n');

    const sources = loadSampleSources();
    // 去重：同名药品只保留一份标准化后的 drugData（也可以按优先级合并）
    const byName = new Map<string, Record<string, unknown>>();
    for (const s of sources) {
      const normalized = normalizeDrugData(s.drugData);
      const name = (normalized.name ?? '') as string;
      if (!name) continue;
      byName.set(name, normalized);
    }

    const neo4jService = new Neo4jService({ get: () => null } as any);
    // 复用 driver（绕开 Nest 初始化）
    (neo4jService as any).driver = driver;

    for (const drugData of byName.values()) {
      await neo4jService.applyDrugSubmissionToGraph({
        eventId,
        submissionType: 'create',
        targetDrugId: null,
        drugData,
      });
    }

    console.log(`ETL 完成：导入 ${byName.size} 个药品`);
  } finally {
    await session.close();
    await driver.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

