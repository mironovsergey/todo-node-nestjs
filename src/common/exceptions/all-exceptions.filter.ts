import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ErrorCode } from '../../config/constants';
import { AppException } from './app.exception';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const { statusCode, code, message, details } = this.normalizeException(exception);

    response.status(statusCode).json({
      success: false,
      error: { code, message, details },
    });
  }

  private normalizeException(exception: unknown): {
    statusCode: number;
    code: ErrorCode;
    message: string;
    details: Record<string, unknown>[];
  } {
    if (exception instanceof AppException) {
      return {
        statusCode: exception.getStatus(),
        code: exception.code,
        message: exception.message,
        details: exception.details,
      };
    }

    if (exception instanceof HttpException) {
      return this.handleHttpException(exception);
    }

    if (exception instanceof Error) {
      return this.handleNativeError(exception);
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'An unexpected error occurred',
      details: [],
    };
  }

  private handleHttpException(exception: HttpException): {
    statusCode: number;
    code: ErrorCode;
    message: string;
    details: Record<string, unknown>[];
  } {
    const status = exception.getStatus();
    const validationMessages = this.extractValidationMessages(exception);

    if (validationMessages) {
      return {
        statusCode: status,
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Validation failed',
        details: validationMessages.map((message) => ({ message })),
      };
    }

    return {
      statusCode: status,
      code: this.statusToCode(status),
      message: exception.message,
      details: [],
    };
  }

  private handleNativeError(exception: Error): {
    statusCode: number;
    code: ErrorCode;
    message: string;
    details: Record<string, unknown>[];
  } {
    // Mongoose CastError (invalid ObjectId)
    if (exception.name === 'CastError') {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
        message: 'Invalid ID format',
        details: [],
      };
    }

    // Mongoose duplicate key (unique constraint violation)
    if ('code' in exception && exception.code === 11000) {
      return {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
        message: 'Resource already exists',
        details: [],
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'An unexpected error occurred',
      details: [],
    };
  }

  private extractValidationMessages(exception: HttpException): string[] | null {
    const response = exception.getResponse();

    if (typeof response !== 'object' || response === null || !('message' in response)) {
      return null;
    }

    const { message } = response;

    if (
      !Array.isArray(message) ||
      !message.every((item): item is string => typeof item === 'string')
    ) {
      return null;
    }

    return message;
  }

  private statusToCode(status: number): ErrorCode {
    const map: Partial<Record<number, ErrorCode>> = {
      [HttpStatus.BAD_REQUEST]: ErrorCode.BAD_REQUEST,
      [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHORIZED_ACCESS,
      [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
      [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
      [HttpStatus.CONFLICT]: ErrorCode.CONFLICT,
      [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.RATE_LIMIT_EXCEEDED,
    };

    return map[status] ?? ErrorCode.INTERNAL_ERROR;
  }
}
