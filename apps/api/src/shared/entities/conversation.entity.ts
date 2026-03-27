import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('conversations')
export class Conversation {
  @PrimaryGeneratedColumn('identity', { type: 'bigint' })
  id: string;

  @Column({ name: 'user_id', type: 'bigint' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'session_id', type: 'varchar', length: 100, nullable: true })
  sessionId: string | null;

  @Column({ type: 'text' })
  question: string;

  @Column({ type: 'text' })
  answer: string;

  @Column({ name: 'intent_type', type: 'varchar', length: 50, nullable: true })
  intentType: string | null;

  @Column({ name: 'graph_data', type: 'jsonb', nullable: true })
  graphData: Record<string, unknown> | null;

  @Column({ name: 'ai_model', type: 'varchar', length: 20, nullable: true })
  aiModel: string | null;

  @Column({ name: 'ai_confidence', type: 'decimal', precision: 3, scale: 2, nullable: true })
  aiConfidence: number | null;

  @Column({ name: 'risk_score', type: 'int', default: 0 })
  riskScore: number;

  @Column({ name: 'review_status', type: 'varchar', length: 20, default: 'pending' })
  reviewStatus: string;

  @Column({ name: 'user_feedback', type: 'varchar', length: 20, default: 'none' })
  userFeedback: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
