import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BusinessException } from '../errors/business.exception';
import { ErrorCodes } from '../errors/error-codes';
import {
  getCorrelationId,
  CORRELATION_HEADER,
} from '../errors/correlation-id.context';
import type {
  ProblemDetails,
  ValidationFieldError,
} from '../errors/problem-details';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const correlationId =
      (typeof request.headers[CORRELATION_HEADER] === 'string'
        ? request.headers[CORRELATION_HEADER]
        : undefined) ?? getCorrelationId();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCodes.INTERNAL_ERROR;
    let title = 'Error interno';
    let detail = 'Ocurrió un error inesperado';
    let errors: ValidationFieldError[] | undefined;

    if (exception instanceof BusinessException) {
      status = exception.getStatus();
      code = exception.code;
      title = exception.title;
      detail = exception.detail;
      errors = exception.errors;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        detail = body;
        title = HttpStatus[status] ?? 'Error';
        code = HttpStatus[status] ?? 'HTTP_ERROR';
      } else if (typeof body === 'object' && body !== null) {
        const obj = body as Record<string, unknown>;
        if (typeof obj.code === 'string') {
          code = obj.code;
        } else if (typeof obj.error === 'string') {
          code = obj.error;
        } else {
          code = HttpStatus[status] ?? 'HTTP_ERROR';
        }
        if (typeof obj.title === 'string') {
          title = obj.title;
        } else {
          title = typeof obj.error === 'string' ? obj.error : (HttpStatus[status] ?? 'Error');
        }
        if (typeof obj.detail === 'string') {
          detail = obj.detail;
        } else if (Array.isArray(obj.message)) {
          detail = obj.message.join('; ');
        } else if (typeof obj.message === 'string') {
          detail = obj.message;
        } else {
          detail = exception.message;
        }
        if (Array.isArray(obj.errors)) {
          errors = obj.errors as ValidationFieldError[];
        }
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `correlationId=${correlationId} ${request.method} ${request.url} — ${exception.message}`,
        exception.stack,
      );
    } else {
      this.logger.error(
        `correlationId=${correlationId} ${request.method} ${request.url} — unknown error`,
        String(exception),
      );
    }

    if (exception instanceof HttpException && status >= 500) {
      this.logger.error(
        `correlationId=${correlationId} ${request.method} ${request.url} — ${exception.message}`,
        exception.stack,
      );
    } else if (exception instanceof HttpException && status < 500) {
      this.logger.warn(
        `correlationId=${correlationId} ${request.method} ${request.url} — ${code}: ${detail}`,
      );
    }

    if (status >= 500) {
      code = ErrorCodes.INTERNAL_ERROR;
      title = 'Error interno';
      detail = 'Ocurrió un error inesperado';
      errors = undefined;
    }

    const problem: ProblemDetails = {
      type: 'about:blank',
      title,
      status,
      detail,
      instance: request.url,
      code,
      correlationId,
      ...(errors && errors.length > 0 ? { errors } : {}),
    };

    response
      .status(status)
      .setHeader('Content-Type', 'application/problem+json')
      .setHeader(CORRELATION_HEADER, correlationId)
      .json(problem);
  }
}
