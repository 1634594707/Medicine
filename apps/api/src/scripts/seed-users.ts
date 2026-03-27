/**
 * 默认用户种子（医生 + 患者）
 * 运行: pnpm run seed:users
 * 默认医生: doctor01 / Doctor123!
 * 默认患者: patient01 / Patient123!
 */
import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../shared/entities/user.entity';
import { DoctorProfile } from '../shared/entities/doctor-profile.entity';

const SALT_ROUNDS = 12;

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

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'medical_kg',
  entities: [User, DoctorProfile],
  synchronize: false,
});

const DEFAULT_DOCTOR = { username: 'doctor01', password: 'Doctor123!', role: 'doctor' as const };
const DEFAULT_PATIENT = { username: 'patient01', password: 'Patient123!', role: 'patient' as const };

async function seed() {
  await dataSource.initialize();
  const userRepo = dataSource.getRepository(User);
  const doctorProfileRepo = dataSource.getRepository(DoctorProfile);

  for (const { username, password, role } of [DEFAULT_DOCTOR, DEFAULT_PATIENT]) {
    const existing = await userRepo.findOne({ where: { username } });
    if (existing) {
      console.log(`用户 ${username} 已存在，跳过`);
      continue;
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = userRepo.create({
      username,
      passwordHash,
      email: null,
      role,
      status: 'active',
    });
    const saved = await userRepo.save(user);
    if (role === 'doctor') {
      await doctorProfileRepo.save(
        doctorProfileRepo.create({
          userId: saved.id,
          realName: '演示医生',
          licenseNumber: `SEED-${saved.id}`,
          certificationStatus: 'approved',
        }),
      );
      console.log(`医生账号已创建: ${username} / ${password}`);
    } else {
      console.log(`患者账号已创建: ${username} / ${password}`);
    }
  }
  await dataSource.destroy();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
