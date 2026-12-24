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
export class LikeStreamLogInterceptor implements NestInterceptor {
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
          const path = normalizePathFromReq(req);

          const eventType = method === 'POST' ? 'LIKE_ADD' : 'LIKE_REMOVE';
          const body = req.body as { postId?: string };
          const targetPostId =
            method === 'POST' ? body?.postId : req.params?.postId;
          if (!targetPostId) return;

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
            path,
            statusCode,
            durationMs,
            targetPostId,
          };

          void this.logsService
            .ingest(userId, { events: [event] })
            .catch(() => {});
        },
      }),
    );
  }
}
