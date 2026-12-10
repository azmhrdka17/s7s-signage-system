import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  messageKey?: string;
  errors?: any;
  tempToken?: string;
  user?: Record<string, any>;
  timestamp: string;
  path: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let messageKey: string | undefined;
    let errors: any = undefined;
    let extraFields: Record<string, any> = {};

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resObj = exceptionResponse as Record<string, any>;
        message = resObj.message || resObj.error || message;
        messageKey = resObj.messageKey;
        errors = resObj.errors;

        // Preserve structured auth/domain metadata (e.g. tempToken, user)
        const {
          statusCode: _sc,
          message: _m,
          error: _e,
          errors: _errs,
          messageKey: _mk,
          ...rest
        } = resObj;
        extraFields = rest;
      }
    } else if (typeof exception === 'object' && exception !== null && 'code' in exception) {
      const prismaErr = exception as { code: string; message: string };
      if (prismaErr.code === 'P2002') {
        statusCode = HttpStatus.CONFLICT;
        message = 'Duplicate record already exists';
        messageKey = 'COMMON_CONFLICT';
      } else if (prismaErr.code === 'P2025') {
        statusCode = HttpStatus.NOT_FOUND;
        message = 'Record not found';
        messageKey = 'COMMON_NOT_FOUND';
      } else {
        message = prismaErr.message || 'Database error';
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    this.logException(exception, request, statusCode);

    const errorResponse: ErrorResponse = {
      statusCode,
      message,
      ...(messageKey && { messageKey }),
      ...(errors && { errors }),
      ...extraFields,
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    response.status(statusCode).json(errorResponse);
  }

  private logException(exception: unknown, request: Request, statusCode: number) {
    const { method, url } = request;
    if (statusCode >= 500 && exception instanceof Error) {
      this.logger.error(`${method} ${url} - ${exception.message}`, exception.stack);
    } else if (exception instanceof Error) {
      this.logger.warn(`${method} ${url} [${statusCode}] - ${exception.message}`);
    } else {
      this.logger.error(`${method} ${url} [${statusCode}] - Unknown exception`, String(exception));
    }
  }
}
