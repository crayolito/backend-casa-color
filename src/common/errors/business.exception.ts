import { HttpException, HttpStatus } from '@nestjs/common';
import type { BusinessExceptionBody, ValidationFieldError } from './problem-details';

export class BusinessException extends HttpException {
  readonly code: string;
  readonly detail: string;
  readonly title: string;
  readonly errors?: ValidationFieldError[];

  constructor(
    code: string,
    detail: string,
    status: number,
    options?: { title?: string; errors?: ValidationFieldError[] },
  ) {
    const title = options?.title ?? defaultTitle(status);
    const body: BusinessExceptionBody = {
      code,
      title,
      detail,
      message: detail,
      ...(options?.errors ? { errors: options.errors } : {}),
    };
    super(body, status);
    this.code = code;
    this.detail = detail;
    this.title = title;
    this.errors = options?.errors;
  }
}

function defaultTitle(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return 'Solicitud inválida';
    case HttpStatus.UNAUTHORIZED:
      return 'No autenticado';
    case HttpStatus.FORBIDDEN:
      return 'Sin permiso';
    case HttpStatus.NOT_FOUND:
      return 'No encontrado';
    case HttpStatus.CONFLICT:
      return 'Conflicto';
    case HttpStatus.UNPROCESSABLE_ENTITY:
      return 'Validación fallida';
    case HttpStatus.TOO_MANY_REQUESTS:
      return 'Demasiadas solicitudes';
    default:
      return status >= 500 ? 'Error interno' : 'Error';
  }
}
