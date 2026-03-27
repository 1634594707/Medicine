/**
 * Neo4j 测试数据导入脚本
 * 运行: pnpm run seed:neo4j
 */
import neo4j from 'neo4j-driver';
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

// 加载 .env.local / .env（不依赖 dotenv）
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

const uri = process.env.NEO4J_URI ?? 'bolt://localhost:7687';
const user = process.env.NEO4J_USER ?? 'neo4j';
const password = process.env.NEO4J_PASSWORD ?? 'password';

async function seed() {
  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  const session = driver.session();

  try {
    // 清空（开发环境）
    await session.run('MATCH (n) DETACH DELETE n');

    // 创建索引 (Neo4j 5 语法需指定索引名)
    await session.run('CREATE INDEX idx_disease_name IF NOT EXISTS FOR (d:Disease) ON (d.name)');
    await session.run('CREATE INDEX idx_drug_name IF NOT EXISTS FOR (d:Drug) ON (d.name)');
    await session.run('CREATE INDEX idx_symptom_name IF NOT EXISTS FOR (s:Symptom) ON (s.name)');

    // 症状
    await session.run(`
      UNWIND $symptoms AS s
      MERGE (symptom:Symptom {name: s.name})
      ON CREATE SET symptom.description = s.desc, symptom.commonness = s.commonness
    `, {
      symptoms: [
        { name: '头痛', desc: '头部疼痛', commonness: 8 },
        { name: '发烧', desc: '体温升高', commonness: 9 },
        { name: '咳嗽', desc: '呼吸道刺激', commonness: 8 },
        { name: '鼻塞', desc: '鼻腔堵塞', commonness: 7 },
      ],
    });

    // 疾病
    await session.run(`
      UNWIND $diseases AS d
      MERGE (disease:Disease {name: d.name})
      ON CREATE SET disease.description = d.desc, disease.severity_level = d.severity
    `, {
      diseases: [
        { name: '普通感冒', desc: '由病毒感染引起的上呼吸道感染', severity: '轻度' },
        { name: '流行性感冒', desc: '由流感病毒引起，症状较重', severity: '中度' },
      ],
    });

    // 药品
    await session.run(`
      UNWIND $drugs AS d
      MERGE (drug:Drug {name: d.name})
      ON CREATE SET drug.generic_name = d.generic, drug.usage = d.usage,
          drug.description = d.desc, drug.side_effects = d.side,
          drug.precautions = d.precautions
    `, {
      drugs: [
        {
          name: '布洛芬',
          generic: 'Ibuprofen',
          usage: '成人每次 0.2-0.4g，每日 3-4 次',
          desc: '解热镇痛药',
          side: '胃肠道不适',
          precautions: '孕妇、肝功能不全者慎用',
        },
        {
          name: '对乙酰氨基酚',
          generic: 'Paracetamol',
          usage: '成人每次 0.5g，每日 3-4 次',
          desc: '解热镇痛',
          side: '偶见皮疹',
          precautions: '肝肾功能不全者慎用',
        },
        {
          name: '复方感冒灵',
          generic: 'Compound Cold',
          usage: '每次 1 袋，每日 3 次',
          desc: '感冒对症治疗',
          side: '嗜睡',
          precautions: '服药期间不宜驾驶',
        },
      ],
    });

    // 症状 -> 疾病 (INDICATES)
    await session.run(`
      MATCH (s:Symptom {name: '头痛'}), (d:Disease {name: '普通感冒'}) MERGE (s)-[:INDICATES {strength: 8}]->(d)
    `);
    await session.run(`
      MATCH (s:Symptom {name: '发烧'}), (d:Disease {name: '普通感冒'}) MERGE (s)-[:INDICATES {strength: 9}]->(d)
    `);
    await session.run(`
      MATCH (s:Symptom {name: '咳嗽'}), (d:Disease {name: '普通感冒'}) MERGE (s)-[:INDICATES {strength: 7}]->(d)
    `);
    await session.run(`
      MATCH (s:Symptom {name: '鼻塞'}), (d:Disease {name: '普通感冒'}) MERGE (s)-[:INDICATES {strength: 8}]->(d)
    `);
    await session.run(`
      MATCH (s:Symptom {name: '头痛'}), (d:Disease {name: '流行性感冒'}) MERGE (s)-[:INDICATES {strength: 9}]->(d)
    `);
    await session.run(`
      MATCH (s:Symptom {name: '发烧'}), (d:Disease {name: '流行性感冒'}) MERGE (s)-[:INDICATES {strength: 10}]->(d)
    `);

    // 药品 -> 疾病 (TREATS)
    await session.run(`
      MATCH (drug:Drug {name: '布洛芬'}), (d:Disease {name: '普通感冒'}) MERGE (drug)-[:TREATS {priority: 9, dosage: '0.2-0.4g'}]->(d)
    `);
    await session.run(`
      MATCH (drug:Drug {name: '对乙酰氨基酚'}), (d:Disease {name: '普通感冒'}) MERGE (drug)-[:TREATS {priority: 8, dosage: '0.5g'}]->(d)
    `);
    await session.run(`
      MATCH (drug:Drug {name: '复方感冒灵'}), (d:Disease {name: '普通感冒'}) MERGE (drug)-[:TREATS {priority: 7}]->(d)
    `);
    await session.run(`
      MATCH (drug:Drug {name: '布洛芬'}), (d:Disease {name: '流行性感冒'}) MERGE (drug)-[:TREATS {priority: 8}]->(d)
    `);

    console.log('Neo4j 测试数据导入完成');
  } finally {
    await session.close();
    await driver.close();
  }
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
