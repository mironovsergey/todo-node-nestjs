import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../../config/constants';

export class AppException extends HttpException {
  public readonly code: ErrorCode;
  public readonly details: Record<string, unknown>[];

  constructor(
    message: string,
    statusCode: HttpStatus,
    code: ErrorCode,
    details: Record<string, unknown>[] = [],
  ) {
    super(message, statusCode);
    this.code = code;
    this.details = details;
  }

  static badRequest(message: string, code: ErrorCode = ErrorCode.BAD_REQUEST): AppException {
    return new AppException(message, HttpStatus.BAD_REQUEST, code);
  }

  static unauthorized(
    message: string,
    code: ErrorCode = ErrorCode.UNAUTHORIZED_ACCESS,
  ): AppException {
    return new AppException(message, HttpStatus.UNAUTHORIZED, code);
  }

  static forbidden(message: string): AppException {
    return new AppException(message, HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN);
  }

  static notFound(message: string, code: ErrorCode = ErrorCode.NOT_FOUND): AppException {
    return new AppException(message, HttpStatus.NOT_FOUND, code);
  }

  static conflict(message: string, code: ErrorCode = ErrorCode.CONFLICT): AppException {
    return new AppException(message, HttpStatus.CONFLICT, code);
  }

  static validation(
    details: Record<string, unknown>[],
    message = 'Validation failed',
  ): AppException {
    return new AppException(message, HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, details);
  }

  static tooManyRequests(retryAfter: number): AppException {
    return new AppException(
      'Too many requests, please try again later',
      HttpStatus.TOO_MANY_REQUESTS,
      ErrorCode.RATE_LIMIT_EXCEEDED,
      [{ retryAfter }],
    );
  }

  static internal(message = 'An unexpected error occurred'): AppException {
    return new AppException(message, HttpStatus.INTERNAL_SERVER_ERROR, ErrorCode.INTERNAL_ERROR);
  }
}
