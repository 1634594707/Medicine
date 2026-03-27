import { Injectable, Logger } from '@nestjs/common';
import Redis, { Redis as RedisClient } from 'ioredis';

@Injectable()
export class RedisService {
  private readonly logger = new Logger(RedisService.name);
  private client: RedisClient | null = null;
  private enabled = false;

  constructor() {
    const url = process.env.REDIS_URL;
    if (!url) return;

    this.enabled = true;
    try {
      this.client = new Redis(url, {
        maxRetriesPerRequest: 2,
        enableOfflineQueue: false,
      });
    } catch (e) {
      this.logger.warn(`Redis init failed: ${(e as Error).message}`);
      this.client = null;
      this.enabled = false;
    }
  }

  isEnabled(): boolean {
    return this.enabled && !!this.client;
  }

  async getString(key: string): Promise<string | null> {
    if (!this.client) return null;
    return this.client.get(key);
  }

  async setex(key: string, ttlSeconds: number, value: string): Promise<void> {
    if (!this.client) return;
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async incr(key: string): Promise<number> {
    if (!this.client) return 0;
    return this.client.incr(key);
  }

  async del(keys: string[]): Promise<void> {
    if (!this.client || keys.length === 0) return;
    await this.client.del(...keys);
  }
}

