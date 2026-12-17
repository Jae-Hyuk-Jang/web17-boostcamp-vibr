import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Response } from 'express';
import type { LogEventDto } from '@repo/dto';

import { LogsService } from 'src/modules/log/logs.service';
import { AuthenticatedRequest } from 'src/common/types/jwt-payload.type';
import {
  getUserIdFromReq,
  getSessionIdFromReq,
  normalizePathFromReq,
  isUnchangedRequest,
} from './logging.utils';

@Injectable()
export class FollowStreamLogInterceptor implements NestInterceptor {
  constructor(private readonly logsService: LogsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const req = http.getRequest<AuthenticatedRequest>();
    const res = http.getResponse<Response>();
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const statusCode = res.statusCode;
          if (statusCode < 200 || statusCode >= 300) return;
          // 이미 그 상태여서 아무것도 바꾸지 않은 요청은 남기지 않는다
          if (isUnchangedRequest(res)) return;

          const method = req.method.toUpperCase();

          // FollowController: POST /follow, DELETE /follow (body에 otherUserId)
          const body = req.body as { otherUserId?: string };
          const targetUserId = body?.otherUserId;
          if (!targetUserId) return;

          const eventType = method === 'POST' ? 'FOLLOW_ADD' : 'FOLLOW_REMOVE';

          // userId는 필수(로그인 전용 정책). 없으면 스킵(방어)
          const userId = getUserIdFromReq(req);
          if (!userId) return;
          const sessionId = getSessionIdFromReq(req);
          const durationMs = Math.max(0, Date.now() - startedAt);

          // sessionId는 있을 때만 포함(사실상 무시 정책 반영)
          const event: LogEventDto = {
            eventType,
            source: 'be',
            ...(sessionId ? { sessionId } : {}),
            method,
            path: normalizePathFromReq(req),
            statusCode,
            durationMs,
            targetUserId,
          };

          void this.logsService
            .ingest(userId, { events: [event] })
            .catch(() => {});
        },
      }),
    );
  }
}
