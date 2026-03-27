import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export type DoctorLevel = 'junior' | 'senior' | 'expert';
export type CertificationStatus = 'pending' | 'approved' | 'rejected';

@Entity('doctor_profiles')
export class DoctorProfile {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id: string;

  @Column({ name: 'user_id', type: 'bigint', unique: true })
  userId: string;

  @OneToOne(() => User, (user) => user.doctorProfile, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'real_name', type: 'varchar', length: 50 })
  realName: string;

  @Column({ name: 'license_number', type: 'varchar', length: 50, unique: true })
  licenseNumber: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  hospital: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  department: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  title: string | null;

  @Column({ type: 'varchar', length: 20, default: 'junior' })
  level: DoctorLevel;

  @Column({ name: 'certification_status', type: 'varchar', length: 20, default: 'pending' })
  certificationStatus: CertificationStatus;

  @Column({ name: 'certification_docs', type: 'jsonb', nullable: true })
  certificationDocs: Record<string, unknown> | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'approved_by', type: 'bigint', nullable: true })
  approvedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
