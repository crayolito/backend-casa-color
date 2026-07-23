import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import {
  CORRELATION_HEADER,
  resolveIncomingCorrelationId,
  runWithCorrelationId,
} from '../errors/correlation-id.context';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const correlationId = resolveIncomingCorrelationId(
      req.headers[CORRELATION_HEADER],
    );
    req.headers[CORRELATION_HEADER] = correlationId;
    res.setHeader(CORRELATION_HEADER, correlationId);
    runWithCorrelationId(correlationId, () => next());
  }
}
