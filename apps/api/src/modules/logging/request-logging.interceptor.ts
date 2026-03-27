import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Observable, catchError, finalize, tap, throwError } from 'rxjs';
import { Repository } from 'typeorm';
import { AuditLog } from '../../shared/entities/audit-log.entity';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  constructor(@InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<any>();
    const response = http.getResponse<any>();

    const traceId = request?.headers?.['x-request-id'] ?? `trace-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const startedAt = Date.now();
    const userId = request?.user?.id ?? null;

    const action = `${request?.method ?? 'NA'} ${request?.route?.path ?? request?.originalUrl ?? request?.url ?? ''}`.trim();
    const ipAddress = request?.ip ?? null;
    const userAgent = request?.headers?.['user-agent'] ?? null;

    return next.handle().pipe(
      tap(() => {
        // no-op: status is readable in finalize
      }),
      catchError((err) => {
        const durationMs = Date.now() - startedAt;
        const statusCode = response?.statusCode ?? 500;
        void this.auditRepo
          .save(
            this.auditRepo.create({
              userId,
              action,
              resourceType: 'http',
              resourceId: traceId,
              details: {
                traceId,
                statusCode,
                durationMs,
                error: String(err?.message ?? err).slice(0, 500),
              },
              ipAddress,
              userAgent,
            }),
          )
          .catch((e) => this.logger.warn(`audit log save failed: ${(e as Error).message}`));

        return throwError(() => err);
      }),
      finalize(() => {
        const durationMs = Date.now() - startedAt;
        const statusCode = response?.statusCode ?? 200;
        // 对错误已经记录过；这里记录成功/兜底
        if (statusCode >= 500) return;

        void this.auditRepo
          .save(
            this.auditRepo.create({
              userId,
              action,
              resourceType: 'http',
              resourceId: traceId,
              details: { traceId, statusCode, durationMs },
              ipAddress,
              userAgent,
            }),
          )
          .catch((e) => this.logger.warn(`audit log save failed: ${(e as Error).message}`));
      }),
    );
  }
}

