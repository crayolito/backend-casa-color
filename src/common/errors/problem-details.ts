export interface ValidationFieldError {
  field: string;
  code: string;
  message: string;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  correlationId: string;
  errors?: ValidationFieldError[];
}

export interface BusinessExceptionBody {
  code: string;
  title: string;
  detail: string;
  message: string;
  errors?: ValidationFieldError[];
}
