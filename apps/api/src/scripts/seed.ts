/**
 * 一键种子脚本：创建默认用户 + 导入 Neo4j 测试图谱
 *
 * 运行：
 *   pnpm -C apps/api db:seed
 */
import { execSync } from 'child_process';

function run(cmd: string) {
  execSync(cmd, { stdio: 'inherit' });
}

async function main() {
  // 默认用户（PostgreSQL）
  run('pnpm -C apps/api seed:users');
  // Neo4j 图谱测试数据
  run('pnpm -C apps/api seed:neo4j');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

