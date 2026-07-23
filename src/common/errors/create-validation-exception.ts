import { HttpStatus } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { BusinessException } from './business.exception';
import { ErrorCodes } from './error-codes';
import type { ValidationFieldError } from './problem-details';

export function createValidationException(
  validationErrors: ValidationError[],
): BusinessException {
  const errors = flattenValidationErrors(validationErrors);
  return new BusinessException(
    ErrorCodes.VALIDATION_ERROR,
    'Uno o más campos no son válidos',
    HttpStatus.UNPROCESSABLE_ENTITY,
    {
      title: 'Validación fallida',
      errors,
    },
  );
}

function flattenValidationErrors(
  validationErrors: ValidationError[],
  parentPath = '',
): ValidationFieldError[] {
  const result: ValidationFieldError[] = [];

  for (const error of validationErrors) {
    const field = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    if (error.constraints) {
      for (const [constraint, message] of Object.entries(error.constraints)) {
        result.push({
          field,
          code: constraint.toUpperCase(),
          message,
        });
      }
    }

    if (error.children && error.children.length > 0) {
      result.push(...flattenValidationErrors(error.children, field));
    }
  }

  return result;
}
