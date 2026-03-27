import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../shared/entities/user.entity';
import { DoctorProfile } from '../../shared/entities/doctor-profile.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const SALT_ROUNDS = 12;
const ACCESS_TTL = '15m';
const REFRESH_TTL = '7d';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(DoctorProfile)
    private doctorProfileRepo: Repository<DoctorProfile>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.userRepo.findOne({
      where: [{ username: dto.username }, ...(dto.email ? [{ email: dto.email }] : [])],
    });
    if (existing) {
      throw new ConflictException(existing.username === dto.username ? '用户名已存在' : '邮箱已存在');
    }
    const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    const user = this.userRepo.create({
      username: dto.username,
      passwordHash,
      email: dto.email ?? null,
      role: dto.role,
      status: 'active',
    });
    const saved = await this.userRepo.save(user);
    if (dto.role === 'doctor') {
      await this.doctorProfileRepo.save(
        this.doctorProfileRepo.create({
          userId: saved.id,
          realName: '',
          licenseNumber: `PENDING-${saved.id}`,
          certificationStatus: 'pending',
        }),
      );
    }
    return this.buildTokens(saved);
  }

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({ where: { username: dto.username } });
    if (!user) throw new UnauthorizedException('用户名或密码错误');
    if (user.status !== 'active') throw new UnauthorizedException('账号已停用');
    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('用户名或密码错误');
    await this.userRepo.update(user.id, { lastLogin: new Date() });
    return this.buildTokens(user);
  }

  async refresh(user: User) {
    return this.buildTokens(user);
  }

  private buildTokens(user: User) {
    const accessToken = this.jwtService.sign(
      { sub: user.id, username: user.username, type: 'access' },
      { expiresIn: ACCESS_TTL, secret: process.env.JWT_ACCESS_SECRET ?? 'change-me-in-production' },
    );
    const refreshToken = this.jwtService.sign(
      { sub: user.id, username: user.username, type: 'refresh' },
      { expiresIn: REFRESH_TTL, secret: process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh' },
    );
    return {
      accessToken,
      refreshToken,
      expiresIn: 900,
      user: { id: user.id, username: user.username, role: user.role, email: user.email },
    };
  }
}
