import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter';
import { BusinessException } from '../errors/business.exception';
import { ErrorCodes } from '../errors/error-codes';
import { createValidationException } from '../errors/create-validation-exception';
import type { ValidationError } from 'class-validator';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let statusCode: number;
  let headers: Record<string, string>;
  let body: unknown;

  const response = {
    status: (code: number) => {
      statusCode = code;
      return response;
    },
    setHeader: (key: string, value: string) => {
      headers[key] = value;
      return response;
    },
    json: (payload: unknown) => {
      body = payload;
      return response;
    },
  };

  const request = {
    method: 'GET',
    url: '/admin/products/1',
    headers: { 'x-request-id': 'corr-test-123' },
  };

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as ArgumentsHost;

  beforeEach(() => {
    filter = new HttpExceptionFilter();
    statusCode = 0;
    headers = {};
    body = null;
  });

  it('emits RFC 9457 for BusinessException with code and correlationId', () => {
    const exception = new BusinessException(
      ErrorCodes.PRODUCT_NOT_FOUND,
      'Producto no encontrado',
      HttpStatus.NOT_FOUND,
    );

    filter.catch(exception, host);

    expect(statusCode).toBe(404);
    expect(headers['Content-Type']).toBe('application/problem+json');
    expect(body).toEqual(
      expect.objectContaining({
        type: 'about:blank',
        title: 'No encontrado',
        status: 404,
        detail: 'Producto no encontrado',
        instance: '/admin/products/1',
        code: ErrorCodes.PRODUCT_NOT_FOUND,
        correlationId: 'corr-test-123',
      }),
    );
  });

  it('returns opaque 500 without stack for unknown errors', () => {
    const exception = new Error('DB connection ECONNREFUSED at host db.internal');

    filter.catch(exception, host);

    expect(statusCode).toBe(500);
    expect(body).toEqual(
      expect.objectContaining({
        status: 500,
        code: ErrorCodes.INTERNAL_ERROR,
        detail: 'Ocurrió un error inesperado',
        correlationId: 'corr-test-123',
      }),
    );
    expect(JSON.stringify(body)).not.toContain('ECONNREFUSED');
    expect(JSON.stringify(body)).not.toContain('db.internal');
    expect(JSON.stringify(body)).not.toContain('stack');
  });

  it('emits 422 with errors[] for validation failures', () => {
    const validationErrors: ValidationError[] = [
      {
        property: 'email',
        constraints: { isEmail: 'email must be an email' },
        children: [],
      },
      {
        property: 'password',
        constraints: { minLength: 'password must be longer' },
        children: [],
      },
    ];
    const exception = createValidationException(validationErrors);

    filter.catch(exception, host);

    expect(statusCode).toBe(422);
    expect(body).toEqual(
      expect.objectContaining({
        code: ErrorCodes.VALIDATION_ERROR,
        status: 422,
        errors: [
          {
            field: 'email',
            code: 'ISEMAIL',
            message: 'email must be an email',
          },
          {
            field: 'password',
            code: 'MINLENGTH',
            message: 'password must be longer',
          },
        ],
      }),
    );
  });
});
